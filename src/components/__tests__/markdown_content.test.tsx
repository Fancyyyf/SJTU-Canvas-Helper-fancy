import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import MarkdownContent from "../markdown_content";

it("renders inline and display math while keeping ordinary code intact", () => {
  const view = render(<MarkdownContent>{"Inline $x^2$ and `code`.\n\n$$\n\\frac{1}{2}\n$$"}</MarkdownContent>);
  expect(view.container.querySelector(".katex math annotation")?.textContent).toBe("x^2");
  expect(view.container.querySelector(".katex-display math annotation")?.textContent).toBe("\\frac{1}{2}");
  expect(screen.getByText("code").tagName).toBe("CODE");
});

it("recovers code wrapped assistant formulas without changing fenced code", () => {
  const view = render(<MarkdownContent recoverWrappedMath>{"`$a+b$`\n\n```text\n$literal$\n```"}</MarkdownContent>);
  expect(view.container.querySelector(".katex math annotation")?.textContent).toBe("a+b");
  expect(screen.getByText("$literal$").closest("pre")).not.toBeNull();
});
