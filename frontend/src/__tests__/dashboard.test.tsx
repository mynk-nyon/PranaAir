import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChartContainer } from "@/components/ChartContainer";
import { ErrorBanner } from "@/components/StateFeedback";
import { getSeverityStyle } from "@/lib/aqiStyles";

describe("StateFeedback & Accessibility Components", () => {
  it("renders explicit error banner without mock data and triggers retry", () => {
    const onRetry = vi.fn();
    render(<ErrorBanner message="Environmental provider timed out." onRetry={onRetry} />);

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

  it("renders screen-reader and keyboard accessible data table fallback for charts", () => {
    render(
      <ChartContainer
        ariaLabel="Sample CO2 emissions chart"
        accessibleTable={{
          caption: "CO2 comparison table",
          headers: ["Mode", "CO2 (kg)"],
          rows: [
            ["Metro Rail", "0.67"],
            ["Solo Petrol Car", "4.10"],
          ],
        }}
      >
        <div>chart-body</div>
      </ChartContainer>,
    );

    expect(screen.getByRole("img", { name: "Sample CO2 emissions chart" })).toBeInTheDocument();
    expect(screen.getByText(/View accessible data table \(2 rows\)/i)).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Mode" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Metro Rail" })).toBeInTheDocument();
  });
});
