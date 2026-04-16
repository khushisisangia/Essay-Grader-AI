import { useState, useEffect, useCallback } from "react";
import type { 
  GradedEssay, 
  ClassInsight, 
  DemoAssignment,
  GradingResult,
  GradedEssayStatus
} from "@workspace/api-client-react/src/generated/api.schemas";

export type AssignmentStatus = "draft" | "grading" | "completed";

export interface Assignment {
  id: string;
  name: string;
  classSection: string;
  maxMarks: number;
  rubric: string;
  createdAt: string;
  status: AssignmentStatus;
  essays: GradedEssay[];
  classInsight?: ClassInsight;
}

const STORAGE_KEY = "essayai_assignments";

export function useAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error("Failed to load assignments", e);
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
  }, [assignments]);

  const addAssignment = useCallback((assignment: Omit<Assignment, "id" | "createdAt" | "status" | "classInsight">) => {
    const newAssignment: Assignment = {
      ...assignment,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: "draft",
    };
    setAssignments(prev => [newAssignment, ...prev]);
    return newAssignment;
  }, []);

  const updateAssignment = useCallback((id: string, updates: Partial<Assignment>) => {
    setAssignments(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  }, []);

  const updateEssay = useCallback((assignmentId: string, studentId: string, updates: Partial<GradedEssay>) => {
    setAssignments(prev => prev.map(a => {
      if (a.id !== assignmentId) return a;
      return {
        ...a,
        essays: a.essays.map(e => e.studentId === studentId ? { ...e, ...updates } : e)
      };
    }));
  }, []);

  const deleteAssignment = useCallback((id: string) => {
    setAssignments(prev => prev.filter(a => a.id !== id));
  }, []);

  const loadDemoData = useCallback((demoData: DemoAssignment) => {
    const demoAssignment: Assignment = {
      ...demoData,
      status: "completed",
    };
    setAssignments(prev => [demoAssignment, ...prev]);
  }, []);

  return {
    assignments,
    addAssignment,
    updateAssignment,
    updateEssay,
    deleteAssignment,
    loadDemoData
  };
}
