import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import type { CanvasVideo } from "./model";
import { canvasAgentSession } from "./canvas_agent_session";
import { prepareVideoAgentDraft, stageVideoAgentDraft } from "./video_agent_bridge";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const video = { source: "canvas", videoId: "42", videoName: "线性代数", playable: true } as CanvasVideo;

beforeEach(() => vi.resetAllMocks());

describe("video Agent draft bridge", () => {
  it("uses existing classroom materials and highlights a playback time without calling an Agent", async () => {
    vi.mocked(invoke).mockResolvedValue({
      text: "[00:01:00](#video=canvas%3A42&t=60) 之前\n[00:05:00](#video=canvas%3A42&t=300) 特征值\n[00:10:00](#video=canvas%3A42&t=600) 之后",
      srt: "", subtitleAvailable: true, warnings: [],
    });
    const draft = await prepareVideoAgentDraft([video], { action: "ask", question: "这里为何成立？", timeSeconds: 300 });
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith("prepare_video_material", expect.objectContaining({ cleanUpPpt: false }));
    expect(draft.references).toEqual([{ recordingKey: "canvas:42", title: "线性代数", timeSeconds: 300 }]);
    expect(draft.prompt).toContain("这里为何成立？");
    expect(draft.prompt).toContain("特征值");
    expect(draft.prompt).not.toContain("#video=");
    expect(draft.prompt).not.toContain("之前");
    expect(draft.prompt).not.toContain("之后");
  });

  it("does not fabricate a summary when subtitle and OCR materials are absent", async () => {
    vi.mocked(invoke).mockResolvedValue({ text: "", srt: "", subtitleAvailable: false, warnings: [] });
    await expect(prepareVideoAgentDraft([video], { action: "summarize" }))
      .rejects.toThrow("暂无可用字幕、转录或 PPT");
  });

  it("stages a reviewable prompt in the selected Agent engine without sending it", () => {
    canvasAgentSession.reset();
    try {
      canvasAgentSession.selectEngine("pi");
      stageVideoAgentDraft({ prompt: "录像引用与问题", references: [{ recordingKey: "canvas:42", title: "线性代数" }] });
      expect(canvasAgentSession.getSnapshot().engine).toBe("pi");
      expect(canvasAgentSession.getSnapshot().input).toBe("录像引用与问题");
      expect(invoke).not.toHaveBeenCalled();
    } finally {
      canvasAgentSession.reset();
    }
  });
});
