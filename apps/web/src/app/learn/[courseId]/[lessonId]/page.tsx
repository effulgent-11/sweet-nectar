import React from 'react';
import { notFound } from 'next/navigation';
import { getLessonByIds, LIVE_COURSES } from '@/lib/courses';
import { LivingCanvasClient } from '@/components/LivingCanvasClient';

export function generateStaticParams() {
  return LIVE_COURSES.flatMap((course) =>
    course.lessons.map((lesson) => ({
      courseId: course.id,
      lessonId: lesson.id,
    }))
  );
}

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;
  const found = getLessonByIds(courseId, lessonId);
  if (!found) {
    notFound();
  }

  return (
    <LivingCanvasClient
      course={found.course}
      lesson={found.lesson}
      concept={found.concept}
      lessonIndex={found.lessonIndex}
      prevLesson={found.prevLesson}
      nextLesson={found.nextLesson}
    />
  );
}
