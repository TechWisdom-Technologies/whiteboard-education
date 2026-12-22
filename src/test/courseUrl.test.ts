import { describe, it, expect } from "vitest";
import { getCoursePath, extractCourseIdFromParam } from "@/lib/utils";

describe("course URL helpers", () => {
  it("builds unique slug--id paths for courses with UUIDs", () => {
    const uuid = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
    expect(getCoursePath({ id: uuid, title: "Master of Business Administration" })).toBe(
      `/courses/master-of-business-administration--${uuid}`
    );
  });

  it("handles missing titles gracefully when building course paths", () => {
    const uuid = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
    expect(getCoursePath({ id: uuid, title: "" })).toBe(`/courses/${uuid}`);
  });

  it("extracts UUID from both bare UUIDs and slug--uuid URLs", () => {
    const uuid = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
    expect(extractCourseIdFromParam(uuid)).toEqual({
      uuid,
      exactId: uuid,
      slugOnly: uuid,
    });
    expect(extractCourseIdFromParam(`master-of-business-administration--${uuid}`)).toEqual({
      uuid,
      exactId: uuid,
      slugOnly: `master-of-business-administration--${uuid}`,
    });
  });

  it("extracts numeric/mock IDs and preserves legacy slug-only URLs", () => {
    expect(extractCourseIdFromParam("bachelor-of-science--42")).toEqual({
      uuid: null,
      exactId: "42",
      slugOnly: "bachelor-of-science",
    });
    expect(extractCourseIdFromParam("42")).toEqual({
      uuid: null,
      exactId: "42",
      slugOnly: "42",
    });
    expect(extractCourseIdFromParam("bachelor-of-computer-science")).toEqual({
      uuid: null,
      exactId: null,
      slugOnly: "bachelor-of-computer-science",
    });
  });
});

