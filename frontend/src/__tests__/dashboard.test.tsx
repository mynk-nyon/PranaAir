import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorBanner } from "@/components/StateFeedback";
import { getSeverityStyle } from "@/lib/aqiStyles";

describe("StateFeedback & Accessibility Components", () => {
  it("renders explicit error banner without mock data and triggers retry", () => {
    const onRetry = vi.fn();
    render(
      <ErrorBanner
        message="Environmental provider timed out."
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/never substitutes mock AQI/i)).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Retry Live Fetch/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("maps severity levels to distinct accessible style tokens", () => {
    expect(getSeverityStyle("good").barColor).toBe("#059669");
    expect(getSeverityStyle("very_unhealthy").barColor).toBe("#e11d48");
    expect(getSeverityStyle("unknown").barColor).toBe("#64748b");
  });
});
