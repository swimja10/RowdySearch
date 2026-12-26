import { BluebookLine } from "./BluebookLine.tsx";
import { Button } from "./Button.tsx";
import { GradeBars } from "./GradeBars.tsx";
import { ProfessorStats } from "./ProfessorStats.tsx";
import { Reviews } from "./Reviews.tsx";
import { Section } from "./Section.tsx";
import { useLookup } from "../context/useLookup.ts";
import { allOfferings, averageBluebook, gradesOf } from "../utils/courses.ts";
import { formatDepartment } from "../utils/format.ts";
import { medianGrade } from "../utils/grades.ts";
import type { Course } from "../utils/gradeData.ts";

type ProfessorPageProps = {
  professorName: string;
};

export function ProfessorPage({ professorName }: ProfessorPageProps) {
  const { professors } = useLookup();
  // Pages are only opened with names that come from the data, so the professor is always found.
  const professor = professors[professorName];
  // An offering is one semester of one of their courses. (utils/gradeData.ts lists the project's
  // words.)
  const offerings = allOfferings(professor);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col">
        <h2 className="text-2xl font-bold">{professor.name}</h2>
        {professor.department !== null && (
          <span className="text-sm text-zinc-400">{formatDepartment(professor.department)}</span>
        )}
      </div>

      <ProfessorStats
        rmp={professor.rmp}
        offerings={offerings}
        medianLabel="Median Grade (All Classes)"
      />

      <Section title="Grades in All Classes">
        <GradeBars grades={gradesOf(offerings)} />
      </Section>

      <Section title={`Classes (${professor.courses.length})`}>
        {professor.courses.map((course) => (
          <CourseRow key={course.code} professorName={professor.name} course={course} />
        ))}
      </Section>

      <Section title="What students say">
        <Reviews reviews={professor.rmp.reviews} />
      </Section>
    </div>
  );
}

type CourseRowProps = {
  professorName: string;
  course: Course;
};

function CourseRow({ professorName, course }: CourseRowProps) {
  const { openClass } = useLookup();
  const median = medianGrade(gradesOf(course.offerings));
  const bluebook = averageBluebook(course.offerings);
  const semesterCount = course.offerings.length;
  const latestSemester = course.offerings[0].semester; // offerings are newest first

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-zinc-800 p-3">
      <div className="flex flex-col items-start gap-0.5">
        <Button
          variant="link"
          className="font-medium"
          onClick={() => openClass(professorName, course.code)}>
          {course.code} · {course.title}
        </Button>
        <span className="text-xs text-zinc-400">
          Latest {latestSemester} · {semesterCount} {semesterCount === 1 ? "semester" : "semesters"}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end text-sm">
        <span>Median {median ?? "—"}</span>
        <BluebookLine bluebook={bluebook} />
      </div>
    </div>
  );
}
