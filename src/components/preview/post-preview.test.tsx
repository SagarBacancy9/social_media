import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PostPreview } from "@/components/preview/post-preview";

describe("PostPreview", () => {
  it("renders platform and handle", () => {
    render(<PostPreview platform="linkedin" handle="Acme" content="Hello world" />);
    expect(screen.getAllByText(/Linkedin/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Acme/).length).toBeGreaterThan(0);
  });
});
