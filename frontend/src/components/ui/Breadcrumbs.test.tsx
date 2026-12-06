import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Breadcrumbs } from "./Breadcrumbs";

describe("Breadcrumbs", () => {
  it("renders links and marks the final item as current page", () => {
    render(
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Safety Center" },
        ]}
      />
    );

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/"
    );
    const current = screen.getByText("Safety Center");
    expect(current).toHaveAttribute("aria-current", "page");
  });

  it("renders a single-item breadcrumb without links", () => {
    render(<Breadcrumbs items={[{ label: "Home" }]} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Home")).toHaveAttribute("aria-current", "page");
  });
});
