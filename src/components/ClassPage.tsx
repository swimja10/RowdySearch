import { BluebookLine } from "./BluebookLine.tsx";
import { Button } from "./Button.tsx";
import { GradeBars } from "./GradeBars.tsx";
import { ProfessorStats } from "./ProfessorStats.tsx";
import { Reviews } from "./Reviews.tsx";
import { Section } from "./Section.tsx";
import { LatestSyllabus, SyllabusLinks } from "./SyllabusLinks.tsx";
import { useLookup } from "../context/useLookup.ts";
import { averageBluebook, findCourse, gradesOf } from "../utils/courses.ts";
import { medianGrade } from "../utils/grades.ts";
import type { ClassOffering, Review } from "../utils/gradeData.ts";

type ClassPageProps = {
  professorName: string;
  courseCode: string;
};

// A class: one professor teaching one course. (The course page is the course with every professor.)
export function ClassPage({ professorName, courseCode }: ClassPageProps) {
  const { professors, openProfessor, openCourse } = useLookup();
  // Pages are only opened with names and codes that come from the data, so both are always found.
  const professor = professors[professorName];
  const course = findCourse(professor, courseCode)!;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start">
        <h2 className="text-2xl font-bold">
          <Button variant="link" onClick={() => openCourse(course.code)}>
            {course.code}
          </Button>{" "}
          · {course.title}
        </h2>
        <span className="text-zinc-400">
          with{" "}
          <Button variant="link" onClick={() => openProfessor(professor.name)}>
            {professor.name}
          </Button>
        </span>
      </div>

      <ProfessorStats
        rmp={professor.rmp}
        offerings={course.offerings}
        medianLabel={`Median Grade in ${course.code}`}
      />

      {/* Offerings are newest first, so the first with a syllabus is the latest. */}
      <Section title="Latest syllabus">
        <LatestSyllabus
          offering={course.offerings.find((offering) => offering.syllabi.length > 0)}
        />
      </Section>

      <Section title={`Grades in ${course.code}`}>
        <GradeBars grades={gradesOf(course.offerings)} />
      </Section>

      <Section title="What students say">
        <Reviews reviews={thisCourseFirst(professor.rmp.reviews, course.code)} />
      </Section>

      <Section title="Every semester">
        {course.offerings.map((offering) => (
          <SemesterRow key={offering.semester} offering={offering} courseTitle={course.title} />
        ))}
      </Section>

      <div className="flex flex-col items-start gap-1">
        <Button variant="link" onClick={() => openCourse(course.code)}>
          Compare every professor who teaches {course.code}
        </Button>
        <Button variant="link" onClick={() => openProfessor(professor.name)}>
          See all of {professor.name}'s classes
        </Button>
      </div>
    </div>
  );
}

// Reviews of this course before reviews of the professor's other courses. RMP keeps the course
// the way the student typed it ("ACC2013", or just "2013"), so only the course number is compared.
function thisCourseFirst(reviews: Review[], courseCode: string): Review[] {
  // With one review or none, there is nothing to put in order.
  if (reviews.length < 2) return [...reviews];

  const courseNumber = courseCode.split(" ")[1]; // "ACC 2013" -> "2013"

  function isThisCourse(review: Review): boolean {
    // "ACC2013" -> ["2013"], or null with no number
    const fourDigits = review.course.match(/\d{4}/);
    return fourDigits?.[0] === courseNumber;
  }

  const ofThisCourse = reviews.filter(isThisCourse);
  const ofOtherCourses = reviews.filter((review) => !isThisCourse(review));
  return [...ofThisCourse, ...ofOtherCourses];
}

type SemesterRowProps = {
  offering: ClassOffering;
  courseTitle: string;
};

// One semester of the class. `offering.titles` is what its sections were listed as that semester.
// Any that isn't the course's title (an older name, or a section's own topic) shows under the
// semester.
function SemesterRow({ offering, courseTitle }: SemesterRowProps) {
  const median = medianGrade(offering.grades);
  const bluebook = averageBluebook([offering]);
  const otherTitles = offering.titles.filter((title) => title !== courseTitle);

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-zinc-800 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="font-medium">{offering.semester}</span>
          {otherTitles.length > 0 && (
            <span className="text-sm text-zinc-400">{otherTitles.join(" · ")}</span>
          )}
        </div>
        <div className="flex flex-col items-end text-sm">
          <span>{median === null ? "No grades yet" : `Median ${median}`}</span>
          <BluebookLine bluebook={bluebook} />
        </div>
      </div>
      <SyllabusLinks syllabi={offering.syllabi} />
    </div>
  );
}
