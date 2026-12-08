use std::collections::{HashMap, HashSet};

use chrono::{DateTime, Datelike};
use futures::{stream, StreamExt};

use super::Client;
use crate::{
    error::Result,
    model::{AnnualCourseStatistic, AnnualReport, Course},
};

impl Client {
    async fn list_all_courses_of_year(&self, token: &str, year: i32) -> Result<Vec<Course>> {
        let mut courses = self.list_courses(token).await?;
        courses.retain(|c| match c.term.start_at.clone() {
            None => false,
            Some(start_at) => {
                let parsed = DateTime::parse_from_rfc3339(&start_at);
                if parsed.is_err() {
                    return false;
                }
                let start_at = parsed.unwrap();
                start_at.year() == year
            }
        });
        Ok(courses)
    }

    pub async fn generate_annual_report(&self, token: &str, year: i32) -> Result<AnnualReport> {
        let courses = self.list_all_courses_of_year(token, year).await?;
        let mut course_to_statistic = HashMap::new();
        let mut active_days = HashSet::new();
        let mut first_submit_at: Option<String> = None;
        let mut last_submit_at: Option<String> = None;
        let mut requests = stream::iter(courses.into_iter().map(|course| async move {
            self.list_course_assignments(course.id, token)
                .await
                .map(|assignments| (course, assignments))
        })).buffer_unordered(4);
        while let Some(result) = requests.next().await {
            let (course, assignments) = result?;
            let mut submit_time_list = vec![];
            let mut assignment_count = 0;
            let mut submitted_count = 0;
            let mut late_count = 0;
            let mut graded_count = 0;
            let mut total_points_possible = 0.0;
            let mut total_score = 0.0;
            for assignment in assignments {
                assignment_count += 1;
                total_points_possible += assignment.points_possible.unwrap_or_default();
                if let Some(submission) = assignment.submission {
                    if let Some(submitted_at) = submission.submitted_at {
                        active_days.insert(submitted_at.chars().take(10).collect::<String>());
                        if first_submit_at
                            .as_ref()
                            .is_none_or(|current| submitted_at < *current)
                        {
                            first_submit_at = Some(submitted_at.clone());
                        }
                        if last_submit_at
                            .as_ref()
                            .is_none_or(|current| submitted_at > *current)
                        {
                            last_submit_at = Some(submitted_at.clone());
                        }
                        submit_time_list.push(submitted_at);
                    }
                    submitted_count += 1;
                    if submission.late {
                        late_count += 1;
                    }
                    if let Some(grade) = submission.grade {
                        if let Ok(score) = grade.parse::<f64>() {
                            total_score += score;
                            graded_count += 1;
                        }
                    }
                }
            }
            course_to_statistic.insert(
                course.id,
                AnnualCourseStatistic {
                    course_id: course.id,
                    course_name: course.name,
                    assignment_count,
                    submitted_count,
                    late_count,
                    graded_count,
                    total_points_possible,
                    total_score,
                    submit_time_list,
                },
            );
        }
        Ok(AnnualReport {
            year,
            active_day_count: active_days.len() as i32,
            first_submit_at,
            last_submit_at,
            course_to_statistic,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::Client;
    use crate::model::{Assignment, Course, Submission, Term};
    use httpmock::prelude::*;

    #[tokio::test]
    async fn annual_report_aggregates_parallel_course_reads() {
        let server = MockServer::start();
        let courses = server.mock(|when, then| {
            when.method(GET).path("/api/v1/courses");
            then.status(200)
                .header("Link", "</api/v1/courses>; rel=\"last\"")
                .json_body(serde_json::to_value(vec![
                    Course { id: 1, name: "A".into(), term: Term { start_at: Some("2025-02-01T00:00:00Z".into()), ..Default::default() }, ..Default::default() },
                    Course { id: 2, name: "B".into(), term: Term { start_at: Some("2025-09-01T00:00:00Z".into()), ..Default::default() }, ..Default::default() },
                    Course { id: 3, name: "Old".into(), term: Term { start_at: Some("2024-09-01T00:00:00Z".into()), ..Default::default() }, ..Default::default() },
                ]).unwrap());
        });
        let first = server.mock(|when, then| {
            when.method(GET).path("/api/v1/courses/1/assignments");
            then.status(200)
                .header("Link", "</api/v1/courses/1/assignments>; rel=\"last\"")
                .json_body(serde_json::to_value(vec![Assignment {
                    id: 11, course_id: 1, name: "Homework".into(), points_possible: Some(10.0),
                    submission: Some(Submission { submitted_at: Some("2025-03-01T12:00:00Z".into()), grade: Some("9".into()), ..Default::default() }),
                    ..Default::default()
                }]).unwrap());
        });
        let second = server.mock(|when, then| {
            when.method(GET).path("/api/v1/courses/2/assignments");
            then.status(200)
                .header("Link", "</api/v1/courses/2/assignments>; rel=\"last\"")
                .json_body(serde_json::to_value(vec![Assignment {
                    id: 22, course_id: 2, name: "Lab".into(), points_possible: Some(20.0),
                    submission: Some(Submission { submitted_at: Some("2025-10-01T12:00:00Z".into()), grade: Some("18".into()), ..Default::default() }),
                    ..Default::default()
                }]).unwrap());
        });
        let old = server.mock(|when, then| {
            when.method(GET).path("/api/v1/courses/3/assignments");
            then.status(200).json_body(serde_json::json!([]));
        });

        let client = Client::new_without_proxy(server.base_url().as_str(), "", "", "", None);
        let report = client.generate_annual_report("token", 2025).await.unwrap();
        courses.assert_hits(1);
        first.assert_hits(1);
        second.assert_hits(1);
        old.assert_hits(0);
        assert_eq!(report.active_day_count, 2);
        assert_eq!(report.first_submit_at.as_deref(), Some("2025-03-01T12:00:00Z"));
        assert_eq!(report.last_submit_at.as_deref(), Some("2025-10-01T12:00:00Z"));
        assert_eq!(report.course_to_statistic.len(), 2);
        assert_eq!(report.course_to_statistic[&1].total_score, 9.0);
        assert_eq!(report.course_to_statistic[&2].total_score, 18.0);
    }
}
