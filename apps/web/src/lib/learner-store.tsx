'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ThemeId } from '@nectar/design-tokens';
import type { ConceptMastery, LearnerProfile } from '@nectar/schema';
import { scheduleNextReview, type RecallGrade } from '@nectar/kernel';
import { getLessonByIds } from './courses';

export interface StudyNote {
  id: string;
  courseId: string;
  lessonId: string;
  blockId: string;
  excerpt: string;
  note: string;
  createdAtIso: string;
}

export interface PersistedLearnerState {
  theme: ThemeId;
  profile: LearnerProfile;
  mastery: Record<string, ConceptMastery>;
  studyNotes: StudyNote[];
  lastVisited: { courseId: string; lessonId: string };
}

const STORAGE_KEY = 'sweet-nectar-learner-v2';

const DEFAULT_LAST_VISITED = {
  courseId: 'ai-engineering-module-01',
  lessonId: 'l1-ai-system-and-prediction',
};

const DEFAULT_STATE: PersistedLearnerState = {
  theme: 'atelier',
  profile: {
    userId: 'founder-local',
    stage: 'professional',
    activeGoal: 'deep_mastery',
    defaultDepth: 'foundational',
    tutorCadence: 'socratic_guide',
    domainBackgrounds: ['javascript'],
  },
  mastery: {
    'ai-system-next-token-prediction': {
      conceptId: 'ai-system-next-token-prediction',
      pMastery: 0.34,
      stabilityDays: 1.5,
      difficulty: 5.0,
      retrievability: 0.72,
      dueAtIso: new Date(Date.now() - 3600_000).toISOString(),
      observedMisconceptions: [],
    },
  },
  studyNotes: [],
  lastVisited: DEFAULT_LAST_VISITED,
};

interface LearnerContextValue {
  state: PersistedLearnerState;
  setTheme: (theme: ThemeId) => void;
  updateProfile: (patch: Partial<LearnerProfile>) => void;
  recordAttempt: (conceptId: string, correct: boolean, rating?: 1 | 2 | 3 | 4, misconceptionId?: string) => void;
  addStudyNote: (note: Omit<StudyNote, 'id' | 'createdAtIso'>) => void;
  deleteStudyNote: (id: string) => void;
  markVisited: (courseId: string, lessonId: string) => void;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

export function LearnerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedLearnerState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedLearnerState>;
        const validLastVisited =
          parsed.lastVisited &&
          getLessonByIds(parsed.lastVisited.courseId, parsed.lastVisited.lessonId)
            ? parsed.lastVisited
            : DEFAULT_LAST_VISITED;

        setState((prev) => ({
          ...prev,
          ...parsed,
          lastVisited: validLastVisited,
          profile: { ...prev.profile, ...(parsed.profile ?? {}) },
          mastery: { ...prev.mastery, ...(parsed.mastery ?? {}) },
          studyNotes: Array.isArray(parsed.studyNotes) ? parsed.studyNotes : prev.studyNotes,
        }));
      }
    } catch {
      // Ignore malformed storage and keep clean defaults
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage quota fallback
      }
    }
  }, [state, hydrated]);

  const setTheme = useCallback((theme: ThemeId) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const updateProfile = useCallback((patch: Partial<LearnerProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const recordAttempt = useCallback(
    (conceptId: string, correct: boolean, rating: 1 | 2 | 3 | 4 = correct ? 3 : 1, misconceptionId?: string) => {
      setState((prev) => {
        const existing = prev.mastery[conceptId] ?? {
          conceptId,
          pMastery: 0.2,
          stabilityDays: 0,
          difficulty: 5.0,
          retrievability: 1.0,
          dueAtIso: new Date().toISOString(),
          observedMisconceptions: [],
        };

        const gradeMap: Record<1 | 2 | 3 | 4, RecallGrade> = {
          1: 'again',
          2: 'hard',
          3: 'good',
          4: 'easy',
        };
        const grade: RecallGrade = correct ? gradeMap[rating] : 'again';
        const updated = scheduleNextReview(existing, grade, new Date());
        const misconceptions =
          misconceptionId && !existing.observedMisconceptions.includes(misconceptionId)
            ? [...existing.observedMisconceptions, misconceptionId]
            : existing.observedMisconceptions;

        return {
          ...prev,
          mastery: {
            ...prev.mastery,
            [conceptId]: {
              ...updated,
              observedMisconceptions: misconceptions,
            },
          },
        };
      });
    },
    []
  );

  const addStudyNote = useCallback((input: Omit<StudyNote, 'id' | 'createdAtIso'>) => {
    setState((prev) => ({
      ...prev,
      studyNotes: [
        {
          ...input,
          id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAtIso: new Date().toISOString(),
        },
        ...prev.studyNotes,
      ],
    }));
  }, []);

  const deleteStudyNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      studyNotes: prev.studyNotes.filter((n) => n.id !== id),
    }));
  }, []);

  const markVisited = useCallback((courseId: string, lessonId: string) => {
    setState((prev) =>
      prev.lastVisited.courseId === courseId && prev.lastVisited.lessonId === lessonId
        ? prev
        : { ...prev, lastVisited: { courseId, lessonId } }
    );
  }, []);

  return (
    <LearnerContext.Provider
      value={{
        state,
        setTheme,
        updateProfile,
        recordAttempt,
        addStudyNote,
        deleteStudyNote,
        markVisited,
      }}
    >
      {children}
    </LearnerContext.Provider>
  );
}

export function useLearner() {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error('useLearner must be used inside LearnerProvider');
  return ctx;
}
