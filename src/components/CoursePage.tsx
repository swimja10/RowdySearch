import { Button } from "./Button.tsx";
import { ClassCard } from "./ClassCard.tsx";
import { CourseStats } from "./CourseStats.tsx";
import { GradeBars } from "./GradeBars.tsx";
import { Section } from "./Section.tsx";
import { LatestSyllabus } from "./SyllabusLinks.tsx";
import { useLookup } from "../context/useLookup.ts";
import {
  courseName,
  gradesOf,
  latestSyllabus,
  teachersOf,
  type Teacher,
} from "../utils/courses.ts";

type CoursePageProps = {
  courseCode: string;
};

// Everyone who has taught a course, so you can compare them side by side.
export function CoursePage({ courseCode }: CoursePageProps) {
  const { professors, searchIndex, openClass } = useLookup();
  // Found by searching the index for the code.
  const teachers = teachersOf(courseCode, professors, searchIndex);

  if (teachers.length === 0) {
    return <p className="py-12 text-center text-zinc-500">No one has taught {courseCode} yet.</p>;
  }

  const everyonesGrades = gradesOf(teachers.flatMap((teacher) => teacher.course.offerings));
  // null for a topics course, where each professor gives the course their own title.
  const name = courseName(teachers);
  // The newest syllabus anyone posted, or null when nobody has posted one.
  const syllabus = latestSyllabus(teachers);
  // Whose syllabus it is, as a link to their class. LatestSyllabus shows it under the semester.
  const syllabusTeacherLink = syllabus && (
    <Button
      variant="link"
      className="text-sm"
      onClick={() => openClass(syllabus.teacher.professor.name, courseCode)}>
      {syllabus.teacher.professor.name}
    </Button>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col">
        <h2 className="text-2xl font-bold">
          {courseCode}
          {name !== null && ` · ${name}`}
        </h2>
        <span className="text-sm text-zinc-400">
          {teachers.length} {teachers.length === 1 ? "professor has" : "professors have"} taught
          this class
          {name === null && ", each with their own topic"}
        </span>
      </div>

      <CourseStats teachers={teachers} />

      <Section title="Latest syllabus">
        <LatestSyllabus offering={syllabus?.offering} teacher={syllabusTeacherLink} />
      </Section>

      <Section title={`Grades in ${courseCode} (Every Professor)`}>
        <GradeBars grades={everyonesGrades} />
      </Section>

      <Section title="Professors, most recent first">
        {teachers.map((teacher) => (
          <ClassCard
            key={teacher.professor.name}
            professor={teacher.professor}
            course={teacher.course}
            detail={classDetail(teacher, name)}
          />
        ))}
      </Section>
    </div>
  );
}

// When a professor's title for the course isn't the course's name (it's their topic, or an older
// name for the course), it goes before when they last taught it.
function classDetail({ course }: Teacher, name: string | null): string {
  const lastTaught = `Last taught ${course.offerings[0].semester}`; // offerings are newest first
  return course.title === name ? lastTaught : `${course.title} · ${lastTaught}`;
}
