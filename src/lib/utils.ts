import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getActiveIntake(intakes: string[]): string | null {
  if (!intakes || intakes.length === 0) return null;
  
  const currentMonthIndex = new Date().getMonth(); // 0-11
  const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  
  const parsedIntakes = intakes.map(intake => {
    const lowerIntake = intake.toLowerCase();
    const monthIndex = monthNames.findIndex(m => lowerIntake.includes(m));
    return { original: intake, monthIndex };
  }).filter(item => item.monthIndex !== -1).sort((a, b) => a.monthIndex - b.monthIndex);

  if (parsedIntakes.length === 0) return intakes[0];

  const activeIntake = parsedIntakes.find(item => item.monthIndex > currentMonthIndex);
  return activeIntake ? activeIntake.original : parsedIntakes[0].original;
}

export function generateSlug(text: string | undefined | null): string {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    // Remove characters that are not alphanumeric, spaces, or hyphens
    .replace(/[^\w\s-]/g, '')
    // Replace spaces and multiple hyphens with a single hyphen
    .replace(/[\s_-]+/g, '-')
    // Remove leading and trailing hyphens
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds an unambiguous course detail URL containing both the readable title slug and the course ID
 * so courses with identical titles across different universities never collide.
 */
export function getCoursePath(course: { id?: string | number | null; title?: string | null }): string {
  const slug = generateSlug(course?.title);
  const id = course?.id !== undefined && course?.id !== null ? String(course.id).trim() : "";
  if (id) {
    return slug ? `/courses/${slug}--${id}` : `/courses/${id}`;
  }
  return `/courses/${slug}`;
}

/**
 * Extracts the exact course ID (UUID, `--id` suffix, or numeric ID) from `/courses/:courseId`,
 * while preserving `slugOnly` as a backward-compatible fallback for legacy slug-only URLs.
 */
export function extractCourseIdFromParam(courseIdParam: string | undefined): {
  uuid: string | null;
  exactId: string | null;
  slugOnly: string;
} {
  if (!courseIdParam) {
    return { uuid: null, exactId: null, slugOnly: "" };
  }

  const uuidMatch = courseIdParam.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
  if (uuidMatch) {
    const uuid = uuidMatch[1];
    return { uuid, exactId: uuid, slugOnly: courseIdParam };
  }

  const sepIdx = courseIdParam.lastIndexOf("--");
  if (sepIdx !== -1) {
    const rawId = courseIdParam.slice(sepIdx + 2).trim();
    if (rawId) {
      return { uuid: null, exactId: rawId, slugOnly: courseIdParam.slice(0, sepIdx) };
    }
  }

  if (/^\d+$/.test(courseIdParam)) {
    return { uuid: null, exactId: courseIdParam, slugOnly: courseIdParam };
  }

  return { uuid: null, exactId: null, slugOnly: courseIdParam };
}
