import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FilterCombobox, byLabel } from "@/components/filter-combobox";
import { ROLES } from "@/lib/credit-constants";

function Harness() {
  const [value, setValue] = useState("");
  const options = [
    { value: "", label: "All roles" },
    ...ROLES.map((role) => ({ value: role, label: role })).sort(byLabel),
  ];
  return (
    <FilterCombobox ariaLabel="Role" value={value} options={options} onChange={setValue} />
  );
}

describe("filter combobox", () => {
  it("alphabetizes options and type-to-find filters them", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox", { name: "Role" });
    fireEvent.focus(input);
    const labels = screen.getAllByRole("option").map((o) => o.textContent);
    expect(labels[0]).toBe("All roles");
    expect(labels.slice(1)).toEqual([...labels.slice(1)].sort((a, b) => a!.localeCompare(b!)));
    fireEvent.change(input, { target: { value: "research" } });
    expect(screen.getByRole("option", { name: "Researcher" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Songwriter" })).toBeNull();
  });

  it("picks with keyboard arrows and Enter", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox", { name: "Role" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "research" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("Researcher");
  });

  it("includes Researcher as a role", () => {
    expect(ROLES).toContain("Researcher");
  });
});
