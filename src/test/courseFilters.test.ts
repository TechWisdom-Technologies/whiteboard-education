import { describe, it, expect } from "vitest";
import { matchesCourseDepartment, matchesCourseLevel, getEffectiveDegreeLevel } from "@/lib/courseFilters";

describe("courseFilters - matchesCourseDepartment", () => {
  it("matches 'all' or empty string as true", () => {
    const course = { title: "Bachelor of Science", category: null };
    expect(matchesCourseDepartment(course, "all")).toBe(true);
    expect(matchesCourseDepartment(course, "All Areas")).toBe(true);
    expect(matchesCourseDepartment(course, "All Fields")).toBe(true);
    expect(matchesCourseDepartment(course, "")).toBe(true);
  });

  it("matches when course.category is set directly (case-insensitive exact match)", () => {
    const course = { title: "Some Course", category: "Engineering" };
    expect(matchesCourseDepartment(course, "Engineering")).toBe(true);
    expect(matchesCourseDepartment(course, "engineering")).toBe(true);
    expect(matchesCourseDepartment(course, "Business & Management")).toBe(false);
    expect(matchesCourseDepartment(course, "Civil Engineering")).toBe(false);
  });

  it("excludes courses when category is null, undefined, or empty string", () => {
    expect(matchesCourseDepartment({ title: "Bachelor of Civil Engineering (Hons)", category: null }, "Engineering")).toBe(false);
    expect(matchesCourseDepartment({ title: "Bachelor of Software Engineering (AI)", category: "" }, "Computer Science & IT")).toBe(false);
    expect(matchesCourseDepartment({ title: "Bachelor of Business Administration", category: "   " }, "Business & Management")).toBe(false);
    expect(matchesCourseDepartment({ title: "Bachelor of Laws (LLB)", category: undefined }, "Law")).toBe(false);
  });

  it("filters strictly by respective department without cross-department title keyword bleed", () => {
    const businessWithAi = { title: "Digital Business & AI", category: "Business & Management" };
    expect(matchesCourseDepartment(businessWithAi, "Business & Management")).toBe(true);
    expect(matchesCourseDepartment(businessWithAi, "Computer Science & IT")).toBe(false);
  });

  it("matches dynamically added custom departments when assigned", () => {
    const course = { title: "Bachelor of International Tourism", category: "Hospitality & Tourism" };
    expect(matchesCourseDepartment(course, "Hospitality & Tourism")).toBe(true);
    expect(matchesCourseDepartment(course, "Business & Management")).toBe(false);
  });
});

describe("courseFilters - matchesCourseLevel", () => {
  it("matches 'all' or empty string", () => {
    const course = { title: "Bachelor of Science", degree_level: "Bachelor" };
    expect(matchesCourseLevel(course, "all")).toBe(true);
    expect(matchesCourseLevel(course, "All Levels")).toBe(true);
  });

  it("matches Bachelor degree level by title or field", () => {
    const course1 = { title: "Bachelor of Computer Science", degree_level: "Bachelor" };
    const course2 = { title: "BSc (Hons) Computer Science", degree_level: "Bachelor's Degree" };
    expect(matchesCourseLevel(course1, "Bachelor")).toBe(true);
    expect(matchesCourseLevel(course2, "Bachelor")).toBe(true);
  });

  it("distinguishes Diploma and Advanced Diploma", () => {
    const advDip = { title: "Advanced Diploma in Business Management", degree_level: "Advanced Diploma" };
    const dip = { title: "Diploma in Information Technology", degree_level: "Diploma" };
    expect(matchesCourseLevel(advDip, "Advanced Diploma")).toBe(true);
    expect(matchesCourseLevel(dip, "Diploma")).toBe(true);
  });
});

