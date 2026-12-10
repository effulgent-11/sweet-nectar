import { CourseSchema, type Course } from '@nectar/schema';
import aiEngineeringRaw from '../../../../courses/ai-engineering/module-01.json';
import pythonFirstPrinciplesRaw from '../../../../courses/python-first-principles/module-01.json';

export const AI_ENGINEERING_COURSE: Course = CourseSchema.parse(aiEngineeringRaw);
export const PYTHON_COURSE: Course = CourseSchema.parse(pythonFirstPrinciplesRaw);

export const LIVE_COURSES: Course[] = [AI_ENGINEERING_COURSE, PYTHON_COURSE];

export interface UpcomingTrack {
  id: string;
  title: string;
  domain: string;
  summary: string;
  firstModule: string;
  wave: string;
}

export const UPCOMING_TRACKS: UpcomingTrack[] = [
  {
    id: 'system-design-track',
    title: 'System Design',
    domain: 'Distributed Systems',
    summary: 'Constraint-driven architecture, consistent hashing, queues, failover physics, and Staff-level trade-off defense.',
    firstModule: 'Module 1: Consistent Hashing & Tail Latency Budgets',
    wave: 'Phase 3 · Wave 1',
  },
  {
    id: 'dsa-track',
    title: 'Data Structures & Algorithms',
    domain: 'Problem Solving',
    summary: 'Invariant discovery, synchronized pointer & tree state tracers, pattern recognition, and adversarial edge-case repair.',
    firstModule: 'Module 1: Sliding Window & Two-Pointer Invariants',
    wave: 'Phase 3 · Wave 2',
  },
  {
    id: 'seo-track',
    title: 'Technical & Strategic SEO',
    domain: 'Search Systems',
    summary: 'Search-engine crawl, render, and index mechanics with live HTML, robots, canonical, and search-intent auditing.',
    firstModule: 'Module 1: Crawlability, Canonicals & Indexation Traps',
    wave: 'Phase 3 · Wave 2',
  },
];

export function getCourseById(courseId: string): Course | undefined {
  return LIVE_COURSES.find((c) => c.id === courseId);
}

export function getLessonByIds(courseId: string, lessonId: string) {
  const course = getCourseById(courseId);
  if (!course) return undefined;
  const lessonIndex = course.lessons.findIndex((l) => l.id === lessonId);
  if (lessonIndex === -1) return undefined;
  const lesson = course.lessons[lessonIndex]!;
  const concept = course.concepts.find((c) => c.id === lesson.coreConceptId) ?? course.concepts[0]!;
  const prevLesson = lessonIndex > 0 ? course.lessons[lessonIndex - 1] : undefined;
  const nextLesson = lessonIndex < course.lessons.length - 1 ? course.lessons[lessonIndex + 1] : undefined;
  return { course, lesson, concept, lessonIndex, prevLesson, nextLesson };
}
