const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./plotly.js","./rolldown-runtime.js"])))=>i.map(i=>d[i]);
import { n as __toESM } from "./rolldown-runtime.js";
import { a as animate, c as require_react, i as set, n as twMerge, o as require_compiler_runtime, r as stagger, s as require_client, t as require_jsx_runtime } from "./libraries.js";
//#region \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
//#endregion
//#region src/components/Button.tsx
var import_client = require_client();
var import_compiler_runtime = require_compiler_runtime();
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function Button(t0) {
	const $ = (0, import_compiler_runtime.c)(10);
	let className;
	let props;
	let t1;
	if ($[0] !== t0) {
		({variant: t1, className, ...props} = t0);
		$[0] = t0;
		$[1] = className;
		$[2] = props;
		$[3] = t1;
	} else {
		className = $[1];
		props = $[2];
		t1 = $[3];
	}
	const variant = t1 === void 0 ? "primary" : t1;
	let t2;
	if ($[4] !== className || $[5] !== variant) {
		t2 = twMerge("transition-colors rounded px-2 py-1 disabled:opacity-30 disabled:cursor-not-allowed", getVariantStyles(variant), className);
		$[4] = className;
		$[5] = variant;
		$[6] = t2;
	} else t2 = $[6];
	let t3;
	if ($[7] !== props || $[8] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			...props,
			className: t2
		});
		$[7] = props;
		$[8] = t2;
		$[9] = t3;
	} else t3 = $[9];
	return t3;
}
function getVariantStyles(variant) {
	switch (variant) {
		case "primary": return "bg-orange-600 text-zinc-100 hover:bg-orange-500 active:bg-orange-400";
		case "secondary": return "bg-zinc-700 hover:bg-zinc-600 active:bg-zinc-500 text-zinc-200";
		case "link": return "p-0 text-left text-orange-400 hover:text-orange-300 active:text-orange-200 hover:underline";
		default: throw new Error(`Invalid variant: ${variant}`);
	}
}
//#endregion
//#region src/components/Footer.tsx
function Footer() {
	const $ = (0, import_compiler_runtime.c)(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
			className: "mt-auto pt-2 text-center text-xs text-zinc-500",
			children: "Created by Jacob Swim"
		});
		$[0] = t0;
	} else t0 = $[0];
	return t0;
}
//#endregion
//#region src/components/ErrorBoundary.tsx
var ErrorBoundary = class extends import_react.Component {
	state = {
		failed: false,
		resetKey: this.props.resetKey
	};
	static getDerivedStateFromError() {
		return { failed: true };
	}
	static getDerivedStateFromProps(props, state) {
		if (props.resetKey === state.resetKey) return null;
		return {
			failed: false,
			resetKey: props.resetKey
		};
	}
	componentDidCatch(error, info) {
		console.error(`RowdySearch: ${this.props.name} crashed.`, error, info.componentStack);
	}
	retry = () => this.setState({ failed: false });
	render() {
		return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
	}
};
//#endregion
//#region src/utils/hostPage.ts
var isOnAWebPage = window.parent !== window;
var GIVE_UP_AFTER_MS$1 = 500;
function askPageForFullScreen(isFullScreen) {
	document.body.classList.toggle("see-through", isFullScreen);
	if (!isOnAWebPage) return Promise.resolve();
	return new Promise((resolve) => {
		window.addEventListener("resize", () => resolve(), { once: true });
		setTimeout(resolve, GIVE_UP_AFTER_MS$1);
		tellWebPage({
			rowdySearch: "fullScreen",
			isFullScreen
		});
	});
}
function closeSidebar() {
	if (isOnAWebPage) tellWebPage({ rowdySearch: "close" });
}
function tellWebPage(message) {
	window.parent.postMessage(message, "*");
}
//#endregion
//#region src/components/StatusScreen.tsx
function StatusScreen(t0) {
	const $ = (0, import_compiler_runtime.c)(2);
	const { children } = t0;
	let t1;
	if ($[0] !== children) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex min-h-screen flex-col items-center gap-3 bg-zinc-900 px-4 py-12 text-center text-zinc-400",
			children
		});
		$[0] = children;
		$[1] = t1;
	} else t1 = $[1];
	return t1;
}
function Problem(t0) {
	const $ = (0, import_compiler_runtime.c)(10);
	const { message, onRetry, offerReload: t1 } = t0;
	const offerReload = t1 === void 0 ? false : t1;
	let t2;
	if ($[0] !== message) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: message });
		$[0] = message;
		$[1] = t2;
	} else t2 = $[1];
	let t3;
	if ($[2] !== onRetry) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: onRetry,
			children: "Try again"
		});
		$[2] = onRetry;
		$[3] = t3;
	} else t3 = $[3];
	let t4;
	if ($[4] !== offerReload) {
		t4 = offerReload && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReloadLink, {});
		$[4] = offerReload;
		$[5] = t4;
	} else t4 = $[5];
	let t5;
	if ($[6] !== t2 || $[7] !== t3 || $[8] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-3 rounded-xl bg-zinc-800 p-6 text-center text-sm text-zinc-300",
			children: [
				t2,
				t3,
				t4
			]
		});
		$[6] = t2;
		$[7] = t3;
		$[8] = t4;
		$[9] = t5;
	} else t5 = $[9];
	return t5;
}
function ReloadLink() {
	const $ = (0, import_compiler_runtime.c)(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs text-zinc-500",
			children: [
				"Still not working?",
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: "index.html",
					className: "text-orange-400 hover:underline",
					children: "Reload RowdySearch"
				})
			]
		});
		$[0] = t0;
	} else t0 = $[0];
	return t0;
}
function CrashScreen(t0) {
	const $ = (0, import_compiler_runtime.c)(3);
	const { onRetry } = t0;
	let t1;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = [];
		$[0] = t1;
	} else t1 = $[0];
	(0, import_react.useEffect)(_temp$19, t1);
	let t2;
	if ($[1] !== onRetry) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusScreen, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Problem, {
			message: "Something went wrong in RowdySearch.",
			onRetry,
			offerReload: true
		}) });
		$[1] = onRetry;
		$[2] = t2;
	} else t2 = $[2];
	return t2;
}
function _temp$19() {
	askPageForFullScreen(false);
}
//#endregion
//#region src/components/Section.tsx
function Section(t0) {
	const $ = (0, import_compiler_runtime.c)(8);
	const { title, children } = t0;
	let t1;
	if ($[0] !== title) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
			className: "text-xs font-semibold uppercase tracking-wide text-zinc-400",
			children: title
		});
		$[0] = title;
		$[1] = t1;
	} else t1 = $[1];
	const t2 = `the ${title} section`;
	let t3;
	if ($[2] !== children || $[3] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
			name: t2,
			fallback: _temp$18,
			children
		});
		$[2] = children;
		$[3] = t2;
		$[4] = t3;
	} else t3 = $[4];
	let t4;
	if ($[5] !== t1 || $[6] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "flex flex-col gap-2",
			children: [t1, t3]
		});
		$[5] = t1;
		$[6] = t3;
		$[7] = t4;
	} else t4 = $[7];
	return t4;
}
function _temp$18(retry) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Problem, {
		message: "Something went wrong showing this part.",
		onRetry: retry
	});
}
//#endregion
//#region src/components/VennIcon.tsx
var RIGHT_CIRCLE = {
	cx: 31,
	cy: 16,
	r: 12.5
};
var STRIPE_MIDDLES = [
	8,
	12,
	16,
	20,
	24
];
function VennIcon(t0) {
	const $ = (0, import_compiler_runtime.c)(21);
	const { className } = t0;
	const id = (0, import_react.useId)();
	const maskId = `${id}-mask`;
	const overlapId = `${id}-overlap`;
	let t1;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { ...RIGHT_CIRCLE });
		$[0] = t1;
	} else t1 = $[0];
	let t2;
	if ($[1] !== overlapId) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("clipPath", {
			id: overlapId,
			children: t1
		});
		$[1] = overlapId;
		$[2] = t2;
	} else t2 = $[2];
	let t3;
	let t4;
	if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			width: "48",
			height: "32",
			fill: "white"
		});
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			...RIGHT_CIRCLE,
			fill: "none",
			stroke: "black",
			strokeWidth: "5.5"
		});
		$[3] = t3;
		$[4] = t4;
	} else {
		t3 = $[3];
		t4 = $[4];
	}
	const t5 = `url(#${overlapId})`;
	let t6;
	if ($[5] === Symbol.for("react.memo_cache_sentinel")) {
		t6 = STRIPE_MIDDLES.map(_temp$17);
		$[5] = t6;
	} else t6 = $[5];
	let t7;
	if ($[6] !== t5) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
			clipPath: t5,
			children: t6
		});
		$[6] = t5;
		$[7] = t7;
	} else t7 = $[7];
	let t8;
	if ($[8] !== maskId || $[9] !== t7) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mask", {
			id: maskId,
			children: [
				t3,
				t4,
				t7
			]
		});
		$[8] = maskId;
		$[9] = t7;
		$[10] = t8;
	} else t8 = $[10];
	let t9;
	if ($[11] !== t2 || $[12] !== t8) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [t2, t8] });
		$[11] = t2;
		$[12] = t8;
		$[13] = t9;
	} else t9 = $[13];
	const t10 = `url(#${maskId})`;
	let t11;
	if ($[14] !== t10) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "16",
			cy: "16",
			r: "14",
			fill: "currentColor",
			mask: t10
		});
		$[14] = t10;
		$[15] = t11;
	} else t11 = $[15];
	let t12;
	if ($[16] === Symbol.for("react.memo_cache_sentinel")) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			...RIGHT_CIRCLE,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2.5"
		});
		$[16] = t12;
	} else t12 = $[16];
	let t13;
	if ($[17] !== className || $[18] !== t11 || $[19] !== t9) {
		t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 32",
			width: "48",
			height: "32",
			className,
			"aria-hidden": "true",
			children: [
				t9,
				t11,
				t12
			]
		});
		$[17] = className;
		$[18] = t11;
		$[19] = t9;
		$[20] = t13;
	} else t13 = $[20];
	return t13;
}
function _temp$17(middle) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
		x: "0",
		y: middle - 1,
		width: "48",
		height: "2",
		fill: "black"
	}, middle);
}
//#endregion
//#region src/components/analytics/SeriesName.tsx
function SeriesName(t0) {
	const $ = (0, import_compiler_runtime.c)(11);
	const { series, onOpen } = t0;
	let t1;
	if ($[0] !== series.color) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "size-3 shrink-0 rounded-full",
			style: { backgroundColor: series.color }
		});
		$[0] = series.color;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== onOpen || $[3] !== series.item) {
		t2 = () => onOpen(series.item);
		$[2] = onOpen;
		$[3] = series.item;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== series.label || $[6] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "link",
			onClick: t2,
			children: series.label
		});
		$[5] = series.label;
		$[6] = t2;
		$[7] = t3;
	} else t3 = $[7];
	let t4;
	if ($[8] !== t1 || $[9] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-center gap-2",
			children: [t1, t3]
		});
		$[8] = t1;
		$[9] = t3;
		$[10] = t4;
	} else t4 = $[10];
	return t4;
}
//#endregion
//#region src/utils/grades.ts
var LETTER_GRADES = [
	"A+",
	"A",
	"A-",
	"B+",
	"B",
	"B-",
	"C+",
	"C",
	"C-",
	"D+",
	"D",
	"D-",
	"F"
];
var GRADES = [
	...LETTER_GRADES,
	"W",
	"IN",
	"IW",
	"IF"
];
var FINISHED_OR_WITHDREW = [...LETTER_GRADES, "W"];
var GRADE_GROUPS = [
	{
		label: "A",
		grades: [
			"A+",
			"A",
			"A-"
		]
	},
	{
		label: "B",
		grades: [
			"B+",
			"B",
			"B-"
		]
	},
	{
		label: "C",
		grades: [
			"C+",
			"C",
			"C-"
		]
	},
	{
		label: "D",
		grades: [
			"D+",
			"D",
			"D-"
		]
	},
	{
		label: "F",
		grades: ["F"]
	},
	{
		label: "W",
		grades: ["W"]
	}
];
function emptyGradeCounts() {
	const counts = {};
	for (const grade of GRADES) counts[grade] = 0;
	return counts;
}
function addGrades(gradeCountsList) {
	const total = emptyGradeCounts();
	for (const counts of gradeCountsList) for (const grade of GRADES) total[grade] += counts[grade];
	return total;
}
function medianGrade(counts) {
	const middleStudent = Math.ceil(countStudents(counts, LETTER_GRADES) / 2);
	if (middleStudent === 0) return null;
	let studentsCounted = 0;
	for (const grade of LETTER_GRADES) {
		studentsCounted += counts[grade];
		if (studentsCounted >= middleStudent) return grade;
	}
	return null;
}
function gradeShares(counts) {
	const total = countStudents(counts, FINISHED_OR_WITHDREW);
	return GRADE_GROUPS.map((group) => ({
		label: group.label,
		percent: total === 0 ? 0 : countStudents(counts, group.grades) / total * 100
	}));
}
function countStudents(counts, grades = GRADES) {
	let students = 0;
	for (const grade of grades) students += counts[grade];
	return students;
}
//#endregion
//#region src/utils/links.ts
var EXTENSION_ID = "geiimkdngembhenfhcnbmlfgbclheoek";
var STORE_LINK = `https://chromewebstore.google.com/detail/${EXTENSION_ID}?utm_source=item-share-cb`;
var STORE_REVIEWS_LINK = `https://chromewebstore.google.com/detail/rowdysearch/${EXTENSION_ID}/reviews`;
function syllabusLink(syllabusCode) {
	return `https://utsa.simplesyllabus.com/en-US/doc/${syllabusCode}`;
}
function rmpLink(rmpId) {
	return `https://www.ratemyprofessors.com/professor/${rmpId}`;
}
//#endregion
//#region src/utils/semesters.ts
var SEASON_ORDER = {
	Spring: 1,
	Summer: 2,
	Fall: 3
};
function semesterRank(semester) {
	const [season, year] = semester.split(" ");
	return Number(year) * 10 + SEASON_ORDER[season];
}
//#endregion
//#region src/utils/statistics.ts
var GRADES_WORST_FIRST = [...LETTER_GRADES].reverse();
var A_GRADES = [
	"A+",
	"A",
	"A-"
];
var D_AND_F_GRADES = [
	"D+",
	"D",
	"D-",
	"F"
];
var WITHDREW = ["W"];
var GRADE_POINTS = {
	"A+": 4,
	A: 4,
	"A-": 3.67,
	"B+": 3.33,
	B: 3,
	"B-": 2.67,
	"C+": 2.33,
	C: 2,
	"C-": 1.67,
	"D+": 1.33,
	D: 1,
	"D-": .67,
	F: 0
};
function average(values) {
	if (values.length === 0) return null;
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function median(values) {
	if (values.length === 0) return null;
	const sorted = [...values].sort((first, second) => first - second);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
function averageGpa(counts) {
	const students = countStudents(counts, LETTER_GRADES);
	if (students === 0) return null;
	let totalPoints = 0;
	for (const grade of LETTER_GRADES) totalPoints += counts[grade] * GRADE_POINTS[grade];
	return totalPoints / students;
}
function percentWhoGot(counts, grades) {
	const students = countStudents(counts, FINISHED_OR_WITHDREW);
	if (students === 0) return null;
	return countStudents(counts, grades) / students * 100;
}
function percentDifference(value, baseline) {
	return (value - baseline) / baseline * 100;
}
function gradePosition(grade) {
	return GRADES_WORST_FIRST.indexOf(grade) + 1;
}
function gradeDistribution(counts, { inPercent, atOrAbove }) {
	const studentsPerGrade = GRADES_WORST_FIRST.map((grade) => counts[grade]);
	const values = atOrAbove ? countAtOrAbove(studentsPerGrade) : studentsPerGrade;
	if (!inPercent) return values;
	const totalStudents = countStudents(counts, FINISHED_OR_WITHDREW);
	return values.map((value) => totalStudents === 0 ? 0 : value / totalStudents * 100);
}
function countAtOrAbove(studentsWorstFirst) {
	const runningTotals = [];
	let studentsSoFar = 0;
	for (let position = studentsWorstFirst.length - 1; position >= 0; position--) {
		studentsSoFar += studentsWorstFirst[position];
		runningTotals[position] = studentsSoFar;
	}
	return runningTotals;
}
//#endregion
//#region src/utils/gradeData.ts
function readProfessors(rawData) {
	if (typeof rawData !== "object" || rawData === null) throw new Error("The professors file should hold each professor under their name, and it doesn't");
	const professors = {};
	const skipped = [];
	for (const [name, rawProfessor] of Object.entries(rawData)) try {
		professors[name] = readProfessor(name, rawProfessor);
	} catch {
		skipped.push(name);
	}
	if (skipped.length > 0) console.warn(`RowdySearch: left out ${skipped.length} professors with broken data:`, skipped);
	return professors;
}
function readProfessor(name, rawProfessor) {
	const courses = [];
	for (const [code, rawCourse] of Object.entries(rawProfessor.courses)) try {
		const course = readCourse(code, rawCourse);
		if (course.offerings.length > 0) courses.push(course);
	} catch {
		console.warn(`RowdySearch: left out ${name}'s ${code}, its data is broken.`);
	}
	if (courses.length === 0) throw new Error(`${name} has no courses`);
	const rmpProfiles = Array.isArray(rawProfessor.rmp) ? rawProfessor.rmp : [];
	const utsaDepartment = readDepartment(rawProfessor.department);
	const rmpDepartment = rmpProfiles[0]?.department ?? null;
	return {
		name,
		department: utsaDepartment ?? rmpDepartment,
		rmp: readRmp(rmpProfiles),
		courses: courses.sort((first, second) => lastTaughtRank(second) - lastTaughtRank(first))
	};
}
function readDepartment(department) {
	return typeof department === "string" && department !== "" ? department : null;
}
function readCourse(code, rawCourse) {
	const offerings = Object.entries(rawCourse.semesters).map(([semester, sections]) => readOffering(semester, sections));
	return {
		code,
		title: rawCourse.courseName,
		offerings: offerings.sort((first, second) => {
			return semesterRank(second.semester) - semesterRank(first.semester);
		})
	};
}
function lastTaughtRank(course) {
	return semesterRank(course.offerings[0].semester);
}
function readOffering(semester, sections) {
	return {
		semester,
		titles: [...new Set(sections.map((section) => section.title))],
		syllabi: sections.flatMap(readSyllabus),
		evaluations: sections.flatMap(readEvaluation),
		grades: addGrades(sections.map(readGradeCounts))
	};
}
function readSyllabus({ section, syllabusCode }) {
	return syllabusCode === null ? [] : [{
		section,
		link: syllabusLink(syllabusCode)
	}];
}
function readEvaluation({ instructorEvaluation, courseEvaluation }) {
	if (typeof instructorEvaluation !== "number" || typeof courseEvaluation !== "number") return [];
	return [{
		instructor: instructorEvaluation,
		course: courseEvaluation
	}];
}
function readGradeCounts(section) {
	const counts = emptyGradeCounts();
	for (const grade of GRADES) {
		const count = section.grades?.[grade];
		counts[grade] = typeof count === "number" ? count : 0;
	}
	return counts;
}
function readRmp(profiles) {
	const isNumber = (value) => typeof value === "number";
	const ratings = profiles.map((profile) => profile.avgRating).filter(isNumber);
	const difficulties = profiles.map((profile) => profile.avgDifficulty).filter(isNumber);
	const wouldTakeAgainPercents = profiles.map((profile) => profile.wouldTakeAgainPercent).filter(isNumber);
	return {
		rating: average(ratings),
		difficulty: average(difficulties),
		wouldTakeAgainPercent: average(wouldTakeAgainPercents),
		profiles: profiles.map((profile) => ({
			department: profile.department,
			link: rmpLink(profile.rmpId)
		})),
		reviews: profiles.flatMap((profile) => {
			return Array.isArray(profile.recentReviews) ? profile.recentReviews : [];
		})
	};
}
//#endregion
//#region src/searcher.ts
var MIN_PREFIX = 3;
var MIN_NAME_PREFIX = 4;
var MIN_TITLE_ABBREVIATION = 4;
var LITTLE_WORDS = /* @__PURE__ */ new Set([
	"a",
	"an",
	"and",
	"at",
	"for",
	"in",
	"of",
	"on",
	"the",
	"to",
	"with"
]);
var ROMAN_NUMERALS = [
	"i",
	"ii",
	"iii",
	"iv",
	"v",
	"vi",
	"vii",
	"viii",
	"ix",
	"x"
];
var SHORTHAND = /* @__PURE__ */ new Map([
	["us", ["united", "states"]],
	["ai", ["artificial", "intelligence"]],
	["ml", ["machine", "learning"]],
	["oop", [
		"object",
		"oriented",
		"programming"
	]],
	["os", ["operating", "systems"]],
	["stats", ["statistics"]],
	["orgo", ["organic", "chemistry"]],
	["govt", ["government"]],
	["eq", ["equations"]]
]);
var NO_MATCH = {
	quality: 0,
	isGuess: true
};
var FOUND = {
	quality: 1,
	isGuess: false
};
var GUESSED_WORD_WEIGHT = .25;
var SMALL_NUMBER_WEIGHT = .5;
function buildSearchIndex(professors) {
	const entries = buildEntries(professors);
	return {
		entriesByNameWord: indexByWord(entries, (entry) => entry.nameWords),
		entriesByCourseWord: indexByWord(entries, (entry) => entry.courseWords),
		subjectCodes: new Set(entries.map((entry) => wordsOf(entry.courseCode)[0])),
		entryCount: entries.length
	};
}
function buildEntries(professors) {
	const built = [];
	for (const professor of Object.values(professors)) for (const course of professor.courses) {
		const titles = course.offerings.flatMap((offering) => offering.titles);
		built.push({
			professorName: professor.name,
			courseCode: course.code,
			title: course.title,
			nameWords: [...new Set(wordsOf(professor.name))],
			courseWords: [...new Set(wordsOf([course.code, ...titles].join(" ")))],
			lastTaught: lastTaughtRank(course)
		});
	}
	return built;
}
function indexByWord(allEntries, wordsOfEntry) {
	const index = /* @__PURE__ */ new Map();
	for (const entry of allEntries) for (const word of wordsOfEntry(entry)) {
		const entriesWithWord = index.get(word) ?? [];
		entriesWithWord.push(entry);
		index.set(word, entriesWithWord);
	}
	return index;
}
function wordsOf(text) {
	return (text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/([a-z])(\d)/g, "$1 $2").match(/[a-z0-9]+/g) ?? []).map((word) => {
		const romanPosition = ROMAN_NUMERALS.indexOf(word);
		return romanPosition === -1 ? word : String(romanPosition + 1);
	});
}
function search(index, query) {
	const queryWords = searchWordsOf(query);
	const matchesByEntry = matchesPerEntry(index, queryWords);
	let mostWordsMatched = 0;
	for (const wordMatches of matchesByEntry.values()) {
		if (onlyNumbersMatch(queryWords, wordMatches)) continue;
		mostWordsMatched = Math.max(mostWordsMatched, countMatched(wordMatches));
	}
	const weights = wordWeights(index, queryWords, matchesByEntry);
	const ranked = [];
	for (const [entry, wordMatches] of matchesByEntry) {
		if (onlyNumbersMatch(queryWords, wordMatches)) continue;
		if (countMatched(wordMatches) !== mostWordsMatched) continue;
		const qualities = wordMatches.map((match) => match.quality);
		ranked.push({
			entry,
			score: weightedAverage(qualities, weights),
			wordsFound: wordMatches.filter((match) => match.quality > 0 && !match.isGuess).length,
			distanceToTitle: titleDistance(entry.title, query)
		});
	}
	ranked.sort(bestFirst);
	return ranked.map(({ entry, score }) => ({
		professor: entry.professorName,
		course: entry.courseCode,
		score
	}));
}
function bestFirst(first, second) {
	const byScore = second.score - first.score;
	const byWordsFound = second.wordsFound - first.wordsFound;
	const byLastTaught = second.entry.lastTaught - first.entry.lastTaught;
	const byTitle = first.distanceToTitle - second.distanceToTitle;
	return byScore || byWordsFound || byLastTaught || byTitle;
}
function searchWordsOf(query) {
	const words = [...new Set(wordsOf(query))];
	const meaningfulWords = words.filter((word) => !LITTLE_WORDS.has(word));
	return meaningfulWords.length > 0 ? meaningfulWords : words;
}
function matchesPerEntry(index, queryWords) {
	const matchesByEntry = /* @__PURE__ */ new Map();
	function record(wordIndex, matches) {
		for (const [entry, match] of matches) {
			if (!matchesByEntry.has(entry)) {
				const noMatchForAnyWord = queryWords.map(() => NO_MATCH);
				matchesByEntry.set(entry, noMatchForAnyWord);
			}
			const wordMatches = matchesByEntry.get(entry);
			wordMatches[wordIndex] = better(wordMatches[wordIndex], match);
		}
	}
	queryWords.forEach((queryWord, wordIndex) => {
		record(wordIndex, nameMatches(index, queryWord));
		record(wordIndex, courseMatches(index, queryWord));
		record(wordIndex, shorthandMatches(index, queryWord));
	});
	for (let wordIndex = 0; wordIndex + 1 < queryWords.length; wordIndex++) {
		const joined = queryWords[wordIndex] + queryWords[wordIndex + 1];
		const startsWithJoined = (word) => word.startsWith(joined) ? FOUND : NO_MATCH;
		for (const entriesByWord of [index.entriesByNameWord, index.entriesByCourseWord]) {
			const matches = entriesMatching(entriesByWord, startsWithJoined);
			record(wordIndex, matches);
			record(wordIndex + 1, matches);
		}
	}
	return matchesByEntry;
}
function nameMatches(index, queryWord) {
	const matchName = (nameWord) => wordMatch(queryWord, nameWord, "name");
	return entriesMatching(index.entriesByNameWord, matchName);
}
function courseMatches(index, queryWord) {
	return entriesMatching(index.entriesByCourseWord, (courseWord) => {
		return wordMatch(queryWord, courseWord, index.subjectCodes.has(courseWord) ? "subject code" : "title");
	});
}
function shorthandMatches(index, queryWord) {
	const spelledOut = SHORTHAND.get(queryWord);
	if (spelledOut === void 0) return /* @__PURE__ */ new Map();
	return entriesInAll(spelledOut.map((word) => courseMatches(index, word)));
}
function entriesInAll(matchesPerWord) {
	const inAll = /* @__PURE__ */ new Map();
	for (const entry of matchesPerWord[0].keys()) {
		if (!matchesPerWord.every((matches) => matches.has(entry))) continue;
		const matchOfEachWord = matchesPerWord.map((matches) => matches.get(entry));
		inAll.set(entry, {
			quality: Math.min(...matchOfEachWord.map((match) => match.quality)),
			isGuess: matchOfEachWord.some((match) => match.isGuess)
		});
	}
	return inAll;
}
function entriesMatching(entriesByWord, matchWord) {
	const matching = /* @__PURE__ */ new Map();
	for (const [word, wordEntries] of entriesByWord) {
		const match = matchWord(word);
		if (match.quality === 0) continue;
		for (const entry of wordEntries) matching.set(entry, better(matching.get(entry) ?? NO_MATCH, match));
	}
	return matching;
}
function better(first, second) {
	return {
		quality: Math.max(first.quality, second.quality),
		isGuess: first.isGuess && second.isGuess
	};
}
function onlyNumbersMatch(queryWords, wordMatches) {
	if (queryWords.every(isSmallNumber)) return false;
	return !wordMatches.some((match, wordIndex) => {
		return match.quality > 0 && !isSmallNumber(queryWords[wordIndex]);
	});
}
function isSmallNumber(word) {
	return /^\d{1,2}$/.test(word);
}
function countMatched(wordMatches) {
	return wordMatches.filter((match) => match.quality > 0).length;
}
function wordWeights(index, queryWords, matchesByEntry) {
	return queryWords.map((queryWord, wordIndex) => {
		const wordRarity = rarity(index, matchesByEntry, wordIndex);
		return isSmallNumber(queryWord) ? wordRarity * SMALL_NUMBER_WEIGHT : wordRarity;
	});
}
function rarity(index, matchesByEntry, wordIndex) {
	let found = 0;
	let guessed = 0;
	for (const wordMatches of matchesByEntry.values()) {
		const { quality, isGuess } = wordMatches[wordIndex];
		if (quality > 0 && isGuess) guessed++;
		else if (quality > 0) found++;
	}
	if (found > 0) return Math.log(1 + index.entryCount / found);
	return Math.log(1 + index.entryCount / Math.max(1, guessed)) * GUESSED_WORD_WEIGHT;
}
function weightedAverage(values, weights) {
	let total = 0;
	let totalWeight = 0;
	values.forEach((value, position) => {
		total += value * weights[position];
		totalWeight += weights[position];
	});
	return total / totalWeight;
}
function titleDistance(title, query) {
	const queryWords = [];
	for (const queryWord of searchWordsOf(query)) queryWords.push(queryWord, ...SHORTHAND.get(queryWord) ?? []);
	const titleWords = searchWordsOf(title);
	const distances = titleWords.map((titleWord) => titleWordDistance(titleWord, queryWords));
	const isPartNotSearched = (wordIndex) => {
		return isSmallNumber(titleWords[wordIndex]) && distances[wordIndex] > 0;
	};
	const isOnlyMissingItsPart = distances.every((distance, wordIndex) => {
		return distance === 0 || isPartNotSearched(wordIndex);
	});
	let total = 0;
	distances.forEach((distance, wordIndex) => {
		const isDiscounted = isOnlyMissingItsPart && isPartNotSearched(wordIndex);
		total += isDiscounted ? distance - .5 : distance;
	});
	return total;
}
function titleWordDistance(titleWord, queryWords) {
	if (queryWords.some((queryWord) => {
		return queryWord === titleWord || isStartOf(queryWord, titleWord, MIN_PREFIX);
	})) return 0;
	const abbreviated = queryWords.find((queryWord) => {
		return titleWord.length >= MIN_PREFIX && queryWord.startsWith(titleWord);
	});
	if (abbreviated !== void 0) return 1 - titleWord.length / abbreviated.length;
	if (queryWords.some((queryWord) => isTypoOf(queryWord, titleWord))) return .5;
	if (isSmallNumber(titleWord)) return 1 + (Number(titleWord) - 1) / 10;
	return 1;
}
function wordMatch(queryWord, word, kind) {
	if (queryWord === word || isStartOf(queryWord, word, kind === "name" ? MIN_NAME_PREFIX : MIN_PREFIX)) return FOUND;
	if (LITTLE_WORDS.has(word)) return NO_MATCH;
	const isLongTitleWord = kind === "title" && word.length >= MIN_TITLE_ABBREVIATION;
	if ((kind === "subject code" || isLongTitleWord) && queryWord.startsWith(word)) return {
		quality: 1,
		isGuess: true
	};
	if (isTypoOf(queryWord, word)) return {
		quality: similarity(queryWord, word),
		isGuess: true
	};
	return NO_MATCH;
}
function isStartOf(queryWord, word, minLength) {
	return queryWord.length >= minLength && word.startsWith(queryWord);
}
function isTypoOf(queryWord, word) {
	const typos = typosAllowed(queryWord);
	if (typos === 0 || Math.abs(queryWord.length - word.length) > typos) return false;
	return editDistance(queryWord, word) <= typos;
}
var ONE_TYPO_FROM = 4;
var TWO_TYPOS_FROM = 8;
function typosAllowed(word) {
	if (/\d/.test(word) || word.length < ONE_TYPO_FROM) return 0;
	return word.length < TWO_TYPOS_FROM ? 1 : 2;
}
function similarity(first, second) {
	return 1 - editDistance(first, second) / Math.max(first.length, second.length);
}
function editDistance(first, second) {
	let twoRowsUp = [];
	let rowAbove = [];
	for (let column = 0; column <= second.length; column++) rowAbove.push(column);
	for (let rowNumber = 1; rowNumber <= first.length; rowNumber++) {
		const row = [rowNumber];
		for (let column = 1; column <= second.length; column++) {
			const isSameLetter = first[rowNumber - 1] === second[column - 1];
			const replaced = rowAbove[column - 1] + (isSameLetter ? 0 : 1);
			const leftOut = rowAbove[column] + 1;
			const added = row[column - 1] + 1;
			row[column] = Math.min(leftOut, added, replaced);
			if (isSwap(first, second, rowNumber, column)) row[column] = Math.min(row[column], twoRowsUp[column - 2] + 1);
		}
		twoRowsUp = rowAbove;
		rowAbove = row;
	}
	return rowAbove[second.length];
}
function isSwap(first, second, rowNumber, column) {
	if (rowNumber < 2 || column < 2) return false;
	return first[rowNumber - 1] === second[column - 2] && first[rowNumber - 2] === second[column - 1];
}
function sharesAWord(query, courseText) {
	return searchWordsOf(query).some((queryWord) => {
		if (isInCourseText(queryWord, courseText)) return true;
		const spelledOut = SHORTHAND.get(queryWord);
		return spelledOut !== void 0 && spelledOut.every((word) => isInCourseText(word, courseText));
	});
}
function sharesEveryWord(query, text) {
	return searchWordsOf(query).every((queryWord) => isInCourseText(queryWord, text));
}
function isInCourseText(queryWord, courseText) {
	return wordsOf(courseText).some((word) => {
		return wordMatch(queryWord, word, word.length >= MIN_TITLE_ABBREVIATION ? "title" : "subject code").quality > 0;
	});
}
function queryNamesPerson(query, name) {
	return searchWordsOf(query).some((queryWord) => isInName(queryWord, name));
}
function wordsBesidesName(query, name) {
	return searchWordsOf(query).filter((queryWord) => !isInName(queryWord, name));
}
function nameWordsNotSearched(name, query) {
	const queryWords = searchWordsOf(query);
	const isSearched = (nameWord) => {
		return queryWords.some((queryWord) => wordMatch(queryWord, nameWord, "name").quality > 0);
	};
	return wordsOf(name).filter((nameWord) => !isSearched(nameWord));
}
function isInName(queryWord, name) {
	return wordsOf(name).some((nameWord) => wordMatch(queryWord, nameWord, "name").quality > 0);
}
//#endregion
//#region src/utils/courses.ts
function findCourse(professor, courseCode) {
	return professor.courses.find((course) => course.code === courseCode);
}
function allOfferings(professor) {
	return professor.courses.flatMap((course) => course.offerings);
}
function teachersOf(courseCode, professors, searchIndex) {
	return search(searchIndex, courseCode).filter((match) => match.course === courseCode).map((match) => {
		const professor = professors[match.professor];
		return {
			professor,
			course: findCourse(professor, courseCode)
		};
	}).sort((first, second) => {
		return lastTaughtRank(second.course) - lastTaughtRank(first.course);
	});
}
function courseName(teachers) {
	const newestSemester = teachers[0].course.offerings[0].semester;
	const titles = teachers.filter((teacher) => teacher.course.offerings[0].semester === newestSemester).map((teacher) => teacher.course.title);
	const uses = /* @__PURE__ */ new Map();
	for (const title of titles) uses.set(title, (uses.get(title) ?? 0) + 1);
	let mostUsedTitle = titles[0];
	let mostUses = 0;
	for (const [title, useCount] of uses) if (useCount > mostUses) {
		mostUsedTitle = title;
		mostUses = useCount;
	}
	return titles.length >= 3 && mostUses * 2 <= titles.length ? null : mostUsedTitle;
}
function gradesOf(offerings) {
	return addGrades(offerings.map((offering) => offering.grades));
}
function averageBluebook(offerings) {
	const evaluations = offerings.flatMap((offering) => offering.evaluations);
	return {
		instructor: average(evaluations.map((evaluation) => evaluation.instructor)),
		course: average(evaluations.map((evaluation) => evaluation.course)),
		sectionCount: evaluations.length
	};
}
function latestSyllabus(teachers) {
	let latest = null;
	for (const teacher of teachers) {
		const offering = teacher.course.offerings.find((each) => each.syllabi.length > 0);
		if (offering === void 0) continue;
		if (latest === null || semesterRank(offering.semester) > semesterRank(latest.offering.semester)) latest = {
			teacher,
			offering
		};
	}
	return latest;
}
function medianBluebook(teachers) {
	const evaluations = teachers.flatMap((teacher) => teacher.course.offerings).flatMap((offering) => offering.evaluations);
	return {
		instructor: median(evaluations.map((evaluation) => evaluation.instructor)),
		course: median(evaluations.map((evaluation) => evaluation.course)),
		sectionCount: evaluations.length
	};
}
function courseRmp(teachers) {
	const onRmp = teachers.map((teacher) => teacher.professor.rmp).filter((rmp) => rmp.profiles.length > 0);
	const hasNumber = (value) => value !== null;
	const ratings = onRmp.map((rmp) => rmp.rating).filter(hasNumber);
	const difficulties = onRmp.map((rmp) => rmp.difficulty).filter(hasNumber);
	const wouldTakeAgainPercents = onRmp.map((rmp) => rmp.wouldTakeAgainPercent).filter(hasNumber);
	return {
		rating: median(ratings),
		difficulty: median(difficulties),
		wouldTakeAgainPercent: median(wouldTakeAgainPercents),
		professorCount: onRmp.length
	};
}
//#endregion
//#region src/utils/comparedItems.ts
var PROFESSORS_TO_START_WITH = 3;
function itemLabel(item) {
	switch (item.type) {
		case "professor": return `${item.professorName} (All Classes)`;
		case "course": return `${item.courseCode} (Every Professor)`;
		case "class": return `${item.professorName} · ${item.courseCode}`;
		default: throw new Error(`Invalid item: ${item}`);
	}
}
function itemKey(item) {
	return JSON.stringify(item);
}
function offeringsForItem(item, { professors, searchIndex }) {
	switch (item.type) {
		case "professor": return allOfferings(professors[item.professorName]);
		case "course": return teachersOf(item.courseCode, professors, searchIndex).flatMap((teacher) => teacher.course.offerings);
		case "class": return findCourse(professors[item.professorName], item.courseCode)?.offerings ?? [];
		default: throw new Error(`Invalid item: ${item}`);
	}
}
function itemsToStartWith(page, { professors, searchIndex }) {
	switch (page.type) {
		case "search": return [];
		case "professor": return [page];
		case "class": return [
			page,
			{
				type: "course",
				courseCode: page.courseCode
			},
			{
				type: "professor",
				professorName: page.professorName
			}
		];
		case "course": return [page, ...teachersOf(page.courseCode, professors, searchIndex).filter(hasGrades).slice(0, PROFESSORS_TO_START_WITH).map((teacher) => ({
			type: "class",
			professorName: teacher.professor.name,
			courseCode: page.courseCode
		}))];
		default: throw new Error(`Invalid page: ${page}`);
	}
}
function hasGrades(teacher) {
	return countStudents(gradesOf(teacher.course.offerings)) > 0;
}
//#endregion
//#region src/utils/series.ts
var SERIES_COLORS = [
	"#3987e5",
	"#d95926",
	"#199e70",
	"#c98500",
	"#d55181",
	"#008300",
	"#9085e9",
	"#e66767"
];
var MAX_SERIES = SERIES_COLORS.length;
function seriesFor(items) {
	return items.map((item, index) => ({
		item,
		color: SERIES_COLORS[index]
	}));
}
function isAdded(seriesList, item) {
	return seriesList.some((series) => itemKey(series.item) === itemKey(item));
}
function withItemAdded(seriesList, item) {
	const unusedColor = SERIES_COLORS.find((color) => !seriesList.some((series) => series.color === color));
	if (isAdded(seriesList, item) || unusedColor === void 0) return seriesList;
	return [...seriesList, {
		item,
		color: unusedColor
	}];
}
function describeSeries({ item, color }, gradeData) {
	const offerings = offeringsForItem(item, gradeData);
	const basics = {
		item,
		key: itemKey(item),
		label: itemLabel(item),
		color,
		grades: gradesOf(offerings)
	};
	if (item.type === "course") {
		const teachers = teachersOf(item.courseCode, gradeData.professors, gradeData.searchIndex);
		return {
			...basics,
			bluebook: medianBluebook(teachers),
			professorName: null,
			rating: courseRmp(teachers).rating,
			courseGpa: null
		};
	}
	const professor = gradeData.professors[item.professorName];
	return {
		...basics,
		bluebook: averageBluebook(offerings),
		professorName: item.professorName,
		rating: professor.rmp.rating,
		courseGpa: item.type === "class" ? wholeCourseGpa(item.courseCode, gradeData) : null
	};
}
function wholeCourseGpa(courseCode, gradeData) {
	return averageGpa(gradesOf(offeringsForItem({
		type: "course",
		courseCode
	}, gradeData)));
}
//#endregion
//#region src/components/analytics/ComparingList.tsx
function ComparingList(t0) {
	const $ = (0, import_compiler_runtime.c)(20);
	const { seriesData, onRemove, onClear, onOpen } = t0;
	let t1;
	if ($[0] !== seriesData.length) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs font-semibold uppercase tracking-wide text-zinc-400",
			children: [
				"Comparing ",
				seriesData.length,
				" of ",
				MAX_SERIES
			]
		});
		$[0] = seriesData.length;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== onClear || $[3] !== seriesData.length) {
		t2 = seriesData.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "link",
			className: "text-xs",
			onClick: onClear,
			children: "Clear all"
		});
		$[2] = onClear;
		$[3] = seriesData.length;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== t1 || $[6] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between",
			children: [t1, t2]
		});
		$[5] = t1;
		$[6] = t2;
		$[7] = t3;
	} else t3 = $[7];
	let t4;
	if ($[8] !== onOpen || $[9] !== onRemove || $[10] !== seriesData) {
		let t5;
		if ($[12] !== onOpen || $[13] !== onRemove) {
			t5 = (series) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-center justify-between gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeriesName, {
					series,
					onOpen
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "px-2 text-xs",
					"aria-label": `Remove ${series.label}`,
					onClick: () => onRemove(series.key),
					children: "✕"
				})]
			}, series.key);
			$[12] = onOpen;
			$[13] = onRemove;
			$[14] = t5;
		} else t5 = $[14];
		t4 = seriesData.map(t5);
		$[8] = onOpen;
		$[9] = onRemove;
		$[10] = seriesData;
		$[11] = t4;
	} else t4 = $[11];
	let t5;
	if ($[15] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "flex flex-col gap-1",
			children: t4
		});
		$[15] = t4;
		$[16] = t5;
	} else t5 = $[16];
	let t6;
	if ($[17] !== t3 || $[18] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-2",
			children: [t3, t5]
		});
		$[17] = t3;
		$[18] = t5;
		$[19] = t6;
	} else t6 = $[19];
	return t6;
}
//#endregion
//#region src/utils/format.ts
function roundHalfUp(value, decimals) {
	const scale = 10 ** decimals;
	const snapped = Number((Math.abs(value) * scale).toFixed(6));
	return Math.sign(value) * Math.round(snapped) / scale;
}
function formatOutOfFive(value) {
	return value === null ? "No ratings" : `${roundHalfUp(value, 1).toFixed(1)} / 5`;
}
function formatRatingPercent(value) {
	return value === null ? "No ratings" : `${roundHalfUp(value, 0)}%`;
}
function formatRating(source, rating) {
	return rating === null ? `No ${source} ratings` : `${source} ${formatOutOfFive(rating)}`;
}
function formatGpa(gpa) {
	return gpa === null ? "—" : roundHalfUp(gpa, 2).toFixed(2);
}
function formatStudentPercent(percent) {
	return percent === null ? "—" : `${roundHalfUp(percent, 0)}%`;
}
function formatDepartment(department) {
	return /(College|ROTC)$/.test(department) ? department : `${department} department`;
}
function formatCount(count, noun) {
	const nounForCount = count === 1 ? noun : `${noun}s`;
	return `${count.toLocaleString("en-US")} ${nounForCount}`;
}
//#endregion
//#region src/components/analytics/ComparisonTable.tsx
var COLUMNS = [
	"Comparing",
	"Median",
	"Avg GPA",
	"vs. course average",
	"A's",
	"D or F",
	"Withdrew",
	"Grades",
	"Bluebook instructor",
	"Bluebook course",
	"RMP"
];
var CENTERED_COLUMNS = ["Median", "Avg GPA"];
var TWO_LINE_COLUMNS = [
	"vs. course average",
	"Bluebook instructor",
	"Bluebook course"
];
function ComparisonTable(t0) {
	const $ = (0, import_compiler_runtime.c)(11);
	const { seriesData, onOpen } = t0;
	let t1;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
			className: "text-xs uppercase tracking-wide text-zinc-400",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: COLUMNS.map(_temp$16) })
		});
		$[0] = t1;
	} else t1 = $[0];
	let t2;
	if ($[1] !== onOpen || $[2] !== seriesData) {
		let t3;
		if ($[4] !== onOpen) {
			t3 = (series) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparisonRow, {
				series,
				onOpen
			}, series.key);
			$[4] = onOpen;
			$[5] = t3;
		} else t3 = $[5];
		t2 = seriesData.map(t3);
		$[1] = onOpen;
		$[2] = seriesData;
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[6] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
			className: "w-full text-left text-sm",
			children: [t1, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: t2 })]
		});
		$[6] = t2;
		$[7] = t3;
	} else t3 = $[7];
	let t4;
	if ($[8] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "border-t border-zinc-700 px-3 py-2 text-xs text-zinc-500",
			children: "Percents are out of everyone who got a grade or withdrew, the same as the sidebar. A whole course's Bluebook and RMP are the median section and the median professor, the same as on its course page."
		});
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== t3) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "overflow-x-auto rounded-xl bg-zinc-800",
			children: [t3, t4]
		});
		$[9] = t3;
		$[10] = t5;
	} else t5 = $[10];
	return t5;
}
function _temp$16(column) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		className: headerClasses(column),
		children: column
	}, column);
}
function headerClasses(column) {
	return twMerge("whitespace-nowrap px-3 py-2 font-semibold", CENTERED_COLUMNS.includes(column) && "text-center", TWO_LINE_COLUMNS.includes(column) && "w-24 whitespace-normal");
}
function ComparisonRow(t0) {
	const $ = (0, import_compiler_runtime.c)(63);
	const { series, onOpen } = t0;
	const { grades } = series;
	let gpa;
	let t1;
	let t2;
	let t3;
	let t4;
	let t5;
	if ($[0] !== grades || $[1] !== onOpen || $[2] !== series) {
		gpa = averageGpa(grades);
		t3 = "border-t border-zinc-700 tabular-nums";
		if ($[9] !== onOpen || $[10] !== series) {
			t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "min-w-44 px-3 py-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeriesName, {
					series,
					onOpen
				})
			});
			$[9] = onOpen;
			$[10] = series;
			$[11] = t4;
		} else t4 = $[11];
		let t6;
		if ($[12] !== grades) {
			t6 = medianGrade(grades) ?? "—";
			$[12] = grades;
			$[13] = t6;
		} else t6 = $[13];
		if ($[14] !== t6) {
			t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "px-3 py-2 text-center font-semibold",
				children: t6
			});
			$[14] = t6;
			$[15] = t5;
		} else t5 = $[15];
		t1 = "px-3 py-2 text-center";
		t2 = formatGpa(gpa);
		$[0] = grades;
		$[1] = onOpen;
		$[2] = series;
		$[3] = gpa;
		$[4] = t1;
		$[5] = t2;
		$[6] = t3;
		$[7] = t4;
		$[8] = t5;
	} else {
		gpa = $[3];
		t1 = $[4];
		t2 = $[5];
		t3 = $[6];
		t4 = $[7];
		t5 = $[8];
	}
	let t6;
	if ($[16] !== t1 || $[17] !== t2) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: t1,
			children: t2
		});
		$[16] = t1;
		$[17] = t2;
		$[18] = t6;
	} else t6 = $[18];
	let t7;
	if ($[19] !== gpa || $[20] !== series.courseGpa) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "whitespace-nowrap px-3 py-2",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CourseComparison, {
				gpa,
				courseGpa: series.courseGpa
			})
		});
		$[19] = gpa;
		$[20] = series.courseGpa;
		$[21] = t7;
	} else t7 = $[21];
	let t8;
	if ($[22] !== grades) {
		t8 = formatStudentPercent(percentWhoGot(grades, A_GRADES));
		$[22] = grades;
		$[23] = t8;
	} else t8 = $[23];
	let t9;
	if ($[24] !== t8) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "px-3 py-2",
			children: t8
		});
		$[24] = t8;
		$[25] = t9;
	} else t9 = $[25];
	let t10;
	if ($[26] !== grades) {
		t10 = formatStudentPercent(percentWhoGot(grades, D_AND_F_GRADES));
		$[26] = grades;
		$[27] = t10;
	} else t10 = $[27];
	let t11;
	if ($[28] !== t10) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "px-3 py-2",
			children: t10
		});
		$[28] = t10;
		$[29] = t11;
	} else t11 = $[29];
	let t12;
	if ($[30] !== grades) {
		t12 = formatStudentPercent(percentWhoGot(grades, WITHDREW));
		$[30] = grades;
		$[31] = t12;
	} else t12 = $[31];
	let t13;
	if ($[32] !== t12) {
		t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "px-3 py-2",
			children: t12
		});
		$[32] = t12;
		$[33] = t13;
	} else t13 = $[33];
	let t14;
	if ($[34] !== grades) {
		t14 = countStudents(grades, FINISHED_OR_WITHDREW).toLocaleString("en-US");
		$[34] = grades;
		$[35] = t14;
	} else t14 = $[35];
	let t15;
	if ($[36] !== t14) {
		t15 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "px-3 py-2",
			children: t14
		});
		$[36] = t14;
		$[37] = t15;
	} else t15 = $[37];
	let t16;
	if ($[38] !== series.bluebook.instructor) {
		t16 = ratingOrDash(series.bluebook.instructor);
		$[38] = series.bluebook.instructor;
		$[39] = t16;
	} else t16 = $[39];
	let t17;
	if ($[40] !== t16) {
		t17 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "whitespace-nowrap px-3 py-2",
			children: t16
		});
		$[40] = t16;
		$[41] = t17;
	} else t17 = $[41];
	let t18;
	if ($[42] !== series.bluebook.course) {
		t18 = ratingOrDash(series.bluebook.course);
		$[42] = series.bluebook.course;
		$[43] = t18;
	} else t18 = $[43];
	let t19;
	if ($[44] !== t18) {
		t19 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "whitespace-nowrap px-3 py-2",
			children: t18
		});
		$[44] = t18;
		$[45] = t19;
	} else t19 = $[45];
	let t20;
	if ($[46] !== series.rating) {
		t20 = ratingOrDash(series.rating);
		$[46] = series.rating;
		$[47] = t20;
	} else t20 = $[47];
	let t21;
	if ($[48] !== t20) {
		t21 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
			className: "whitespace-nowrap px-3 py-2",
			children: t20
		});
		$[48] = t20;
		$[49] = t21;
	} else t21 = $[49];
	let t22;
	if ($[50] !== t11 || $[51] !== t13 || $[52] !== t15 || $[53] !== t17 || $[54] !== t19 || $[55] !== t21 || $[56] !== t3 || $[57] !== t4 || $[58] !== t5 || $[59] !== t6 || $[60] !== t7 || $[61] !== t9) {
		t22 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
			className: t3,
			children: [
				t4,
				t5,
				t6,
				t7,
				t9,
				t11,
				t13,
				t15,
				t17,
				t19,
				t21
			]
		});
		$[50] = t11;
		$[51] = t13;
		$[52] = t15;
		$[53] = t17;
		$[54] = t19;
		$[55] = t21;
		$[56] = t3;
		$[57] = t4;
		$[58] = t5;
		$[59] = t6;
		$[60] = t7;
		$[61] = t9;
		$[62] = t22;
	} else t22 = $[62];
	return t22;
}
function ratingOrDash(rating) {
	return rating === null ? "—" : formatOutOfFive(rating);
}
function CourseComparison(t0) {
	const $ = (0, import_compiler_runtime.c)(14);
	const { gpa, courseGpa } = t0;
	if (gpa === null || courseGpa === null) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-zinc-500",
				children: "—"
			});
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	if (courseGpa === 0) {
		if (gpa === 0) {
			let t1;
			if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
				t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Same as average" });
				$[1] = t1;
			} else t1 = $[1];
			return t1;
		}
		let t1;
		if ($[2] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-zinc-500",
				children: "—"
			});
			$[2] = t1;
		} else t1 = $[2];
		return t1;
	}
	let t1;
	let t2;
	let t3;
	let t4;
	if ($[3] !== courseGpa || $[4] !== gpa) {
		t4 = Symbol.for("react.early_return_sentinel");
		bb0: {
			const difference = roundHalfUp(percentDifference(gpa, courseGpa), 0);
			if (difference === 0) {
				let t5;
				if ($[9] === Symbol.for("react.memo_cache_sentinel")) {
					t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Same as average" });
					$[9] = t5;
				} else t5 = $[9];
				t4 = t5;
				break bb0;
			}
			if (difference > 0) {
				t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-medium text-green-400",
					children: [
						"▲ ",
						difference,
						"% higher"
					]
				});
				break bb0;
			}
			t1 = "font-medium text-red-400";
			t2 = "▼ ";
			t3 = Math.abs(difference);
		}
		$[3] = courseGpa;
		$[4] = gpa;
		$[5] = t1;
		$[6] = t2;
		$[7] = t3;
		$[8] = t4;
	} else {
		t1 = $[5];
		t2 = $[6];
		t3 = $[7];
		t4 = $[8];
	}
	if (t4 !== Symbol.for("react.early_return_sentinel")) return t4;
	let t5;
	if ($[10] !== t1 || $[11] !== t2 || $[12] !== t3) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: t1,
			children: [
				t2,
				t3,
				"% lower"
			]
		});
		$[10] = t1;
		$[11] = t2;
		$[12] = t3;
		$[13] = t5;
	} else t5 = $[13];
	return t5;
}
//#endregion
//#region \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep, importerUrl) {
	return new URL(dep, importerUrl).href;
};
var seen = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(specifier, import.meta.url);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			if (dep.href in seen) return;
			seen[dep.href] = true;
			const isCss = isCssPreloadUrl(dep);
			if (preloadedHrefs === void 0) {
				preloadedHrefs = {
					all: /* @__PURE__ */ new Set(),
					styles: /* @__PURE__ */ new Set()
				};
				const links = document.getElementsByTagName("link");
				for (let i = links.length - 1; i >= 0; i--) {
					const link = links[i];
					preloadedHrefs.all.add(link.href);
					if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
				}
			}
			if ((isCss ? preloadedHrefs.styles : preloadedHrefs.all).has(dep.href)) return;
			const link = document.createElement("link");
			link.rel = isCss ? "stylesheet" : scriptRel;
			if (!isCss) link.as = "script";
			link.crossOrigin = "";
			link.href = dep.href;
			if (cspNonce) link.setAttribute("nonce", cspNonce);
			document.head.appendChild(link);
			if (isCss) return new Promise((res, rej) => {
				link.addEventListener("load", res);
				link.addEventListener("error", () => rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`)));
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
//#endregion
//#region src/components/analytics/PlotlyChart.tsx
var ZINC_100 = "#f4f4f5";
var ZINC_300 = "#d4d4d8";
var ZINC_700 = "#3f3f46";
var ZINC_800 = "#27272a";
var DARK_LAYOUT = {
	paper_bgcolor: "rgba(0, 0, 0, 0)",
	plot_bgcolor: "rgba(0, 0, 0, 0)",
	font: {
		color: ZINC_300,
		family: "system-ui, sans-serif",
		size: 13
	},
	margin: {
		l: 64,
		r: 16,
		t: 40,
		b: 56
	},
	legend: {
		orientation: "h",
		x: 0,
		y: 1.02,
		yanchor: "bottom"
	},
	hoverlabel: {
		bgcolor: ZINC_800,
		bordercolor: ZINC_700,
		font: { color: ZINC_100 }
	},
	dragmode: false
};
var AXIS_STYLE = {
	gridcolor: ZINC_800,
	linecolor: ZINC_700,
	zerolinecolor: ZINC_700,
	automargin: true,
	fixedrange: true
};
var CONFIG = {
	displaylogo: false,
	responsive: true,
	doubleClick: false,
	showSendToCloud: false,
	modeBarButtonsToRemove: [
		"zoom2d",
		"pan2d",
		"select2d",
		"lasso2d",
		"zoomIn2d",
		"zoomOut2d",
		"autoScale2d",
		"resetScale2d"
	]
};
var plotlyDownload = null;
var RETRY_EVENT = "rowdysearch:retry-charts";
function downloadPlotly() {
	if (plotlyDownload === null) {
		plotlyDownload = __vitePreload(() => import("./plotly.js").then((n) => /* @__PURE__ */ __toESM(n.t(), 1)).then((module) => module.default), __vite__mapDeps([0,1]), import.meta.url);
		plotlyDownload.catch(() => {
			plotlyDownload = null;
		});
	}
	return plotlyDownload;
}
function retryAllCharts() {
	plotlyDownload = null;
	window.dispatchEvent(new Event(RETRY_EVENT));
}
function PlotlyChart(t0) {
	const $ = (0, import_compiler_runtime.c)(22);
	const { data, layout, className: t1 } = t0;
	const className = t1 === void 0 ? "h-80" : t1;
	const chartRef = (0, import_react.useRef)(null);
	const [plotly, setPlotly] = (0, import_react.useState)(null);
	const [downloadFailed, setDownloadFailed] = (0, import_react.useState)(false);
	const [timesRetried, setTimesRetried] = (0, import_react.useState)(0);
	let t2;
	let t3;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t2 = () => {
			const tryAgain = () => {
				setDownloadFailed(false);
				setTimesRetried(_temp$15);
			};
			window.addEventListener(RETRY_EVENT, tryAgain);
			return () => window.removeEventListener(RETRY_EVENT, tryAgain);
		};
		t3 = [];
		$[0] = t2;
		$[1] = t3;
	} else {
		t2 = $[0];
		t3 = $[1];
	}
	(0, import_react.useEffect)(t2, t3);
	let t4;
	if ($[2] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = () => {
			let isCurrent = true;
			downloadPlotly().then((loaded) => {
				if (isCurrent) setPlotly(() => loaded);
			}).catch((error) => {
				console.error("RowdySearch: couldn't load the chart library.", error);
				if (isCurrent) setDownloadFailed(true);
			});
			return () => {
				isCurrent = false;
			};
		};
		$[2] = t4;
	} else t4 = $[2];
	let t5;
	if ($[3] !== timesRetried) {
		t5 = [timesRetried];
		$[3] = timesRetried;
		$[4] = t5;
	} else t5 = $[4];
	(0, import_react.useEffect)(t4, t5);
	let t6;
	let t7;
	if ($[5] !== data || $[6] !== layout || $[7] !== plotly) {
		t6 = () => {
			if (plotly === null || chartRef.current === null) return;
			const darkLayout = {
				...DARK_LAYOUT,
				...layout,
				xaxis: {
					...AXIS_STYLE,
					...layout.xaxis
				},
				yaxis: {
					...AXIS_STYLE,
					...layout.yaxis
				}
			};
			plotly.react(chartRef.current, data, darkLayout, CONFIG);
		};
		t7 = [
			plotly,
			data,
			layout
		];
		$[5] = data;
		$[6] = layout;
		$[7] = plotly;
		$[8] = t6;
		$[9] = t7;
	} else {
		t6 = $[8];
		t7 = $[9];
	}
	(0, import_react.useEffect)(t6, t7);
	let t8;
	let t9;
	if ($[10] !== plotly) {
		t8 = () => {
			const chart = chartRef.current;
			if (plotly === null || chart === null) return;
			return () => plotly.purge(chart);
		};
		t9 = [plotly];
		$[10] = plotly;
		$[11] = t8;
		$[12] = t9;
	} else {
		t8 = $[11];
		t9 = $[12];
	}
	(0, import_react.useEffect)(t8, t9);
	if (downloadFailed && plotly === null) {
		const t10 = `flex w-full flex-col items-center justify-center gap-3 rounded-xl bg-zinc-800 text-sm text-zinc-300 ${className}`;
		let t11;
		let t12;
		if ($[13] === Symbol.for("react.memo_cache_sentinel")) {
			t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "The charts couldn't load." });
			t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				onClick: retryAllCharts,
				children: "Try again"
			});
			$[13] = t11;
			$[14] = t12;
		} else {
			t11 = $[13];
			t12 = $[14];
		}
		let t13;
		if ($[15] !== t10) {
			t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: t10,
				children: [t11, t12]
			});
			$[15] = t10;
			$[16] = t13;
		} else t13 = $[16];
		return t13;
	}
	const t10 = `w-full ${className}`;
	let t11;
	if ($[17] !== plotly) {
		t11 = plotly === null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "py-12 text-center text-sm text-zinc-500",
			children: "Loading chart..."
		});
		$[17] = plotly;
		$[18] = t11;
	} else t11 = $[18];
	let t12;
	if ($[19] !== t10 || $[20] !== t11) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: chartRef,
			className: t10,
			children: t11
		});
		$[19] = t10;
		$[20] = t11;
		$[21] = t12;
	} else t12 = $[21];
	return t12;
}
function _temp$15(count) {
	return count + 1;
}
//#endregion
//#region src/components/analytics/Toggle.tsx
function Toggle(t0) {
	const $ = (0, import_compiler_runtime.c)(15);
	const { choices, firstIsOn, onChange } = t0;
	const t1 = firstIsOn ? "primary" : "secondary";
	let t2;
	if ($[0] !== onChange) {
		t2 = () => onChange(true);
		$[0] = onChange;
		$[1] = t2;
	} else t2 = $[1];
	let t3;
	if ($[2] !== choices[0] || $[3] !== t1 || $[4] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: t1,
			onClick: t2,
			children: choices[0]
		});
		$[2] = choices[0];
		$[3] = t1;
		$[4] = t2;
		$[5] = t3;
	} else t3 = $[5];
	const t4 = firstIsOn ? "secondary" : "primary";
	let t5;
	if ($[6] !== onChange) {
		t5 = () => onChange(false);
		$[6] = onChange;
		$[7] = t5;
	} else t5 = $[7];
	let t6;
	if ($[8] !== choices[1] || $[9] !== t4 || $[10] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: t4,
			onClick: t5,
			children: choices[1]
		});
		$[8] = choices[1];
		$[9] = t4;
		$[10] = t5;
		$[11] = t6;
	} else t6 = $[11];
	let t7;
	if ($[12] !== t3 || $[13] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex gap-1 rounded-lg bg-zinc-800 p-1 text-sm",
			children: [t3, t6]
		});
		$[12] = t3;
		$[13] = t6;
		$[14] = t7;
	} else t7 = $[14];
	return t7;
}
//#endregion
//#region src/components/analytics/GradeDistributionChart.tsx
function GradeDistributionChart(t0) {
	const $ = (0, import_compiler_runtime.c)(44);
	const { seriesData } = t0;
	const [inPercent, setInPercent] = (0, import_react.useState)(true);
	const [asLines, setAsLines] = (0, import_react.useState)(true);
	const [eachGrade, setEachGrade] = (0, import_react.useState)(true);
	const atOrAbove = !eachGrade;
	let namesWithoutGrades;
	let t1;
	let t2;
	let withoutGrades;
	if ($[0] !== asLines || $[1] !== atOrAbove || $[2] !== inPercent || $[3] !== seriesData) {
		t2 = Symbol.for("react.early_return_sentinel");
		bb0: {
			const withGrades = seriesData.filter(_temp$14);
			withoutGrades = seriesData.filter((series_0) => !withGrades.includes(series_0));
			namesWithoutGrades = withoutGrades.map(_temp2$4).join(", ");
			if (withGrades.length === 0) {
				let t3;
				if ($[8] === Symbol.for("react.memo_cache_sentinel")) {
					t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-zinc-500",
						children: "None of these have grades released yet."
					});
					$[8] = t3;
				} else t3 = $[8];
				t2 = t3;
				break bb0;
			}
			let t3;
			if ($[9] !== asLines || $[10] !== atOrAbove || $[11] !== inPercent) {
				t3 = (series_2) => {
					const values = gradeDistribution(series_2.grades, {
						inPercent,
						atOrAbove
					});
					return {
						type: asLines ? "scatter" : "bar",
						mode: "lines+markers",
						name: series_2.label,
						x: GRADES_WORST_FIRST,
						y: values,
						customdata: values.map((value) => {
							if (inPercent) return formatStudentPercent(value);
							return `${value.toLocaleString("en-US")} students`;
						}),
						hovertemplate: "%{customdata}",
						line: {
							color: series_2.color,
							width: 2
						},
						marker: {
							color: series_2.color,
							size: 8
						}
					};
				};
				$[9] = asLines;
				$[10] = atOrAbove;
				$[11] = inPercent;
				$[12] = t3;
			} else t3 = $[12];
			t1 = withGrades.map(t3);
		}
		$[0] = asLines;
		$[1] = atOrAbove;
		$[2] = inPercent;
		$[3] = seriesData;
		$[4] = namesWithoutGrades;
		$[5] = t1;
		$[6] = t2;
		$[7] = withoutGrades;
	} else {
		namesWithoutGrades = $[4];
		t1 = $[5];
		t2 = $[6];
		withoutGrades = $[7];
	}
	if (t2 !== Symbol.for("react.early_return_sentinel")) return t2;
	const data = t1;
	let t3;
	if ($[13] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = {
			title: { text: "Grade" },
			type: "category"
		};
		$[13] = t3;
	} else t3 = $[13];
	let t4;
	if ($[14] !== atOrAbove || $[15] !== inPercent) {
		t4 = yAxisTitle(inPercent, atOrAbove);
		$[14] = atOrAbove;
		$[15] = inPercent;
		$[16] = t4;
	} else t4 = $[16];
	let t5;
	if ($[17] !== t4) {
		t5 = { text: t4 };
		$[17] = t4;
		$[18] = t5;
	} else t5 = $[18];
	const t6 = inPercent ? "%" : "";
	let t7;
	if ($[19] !== t5 || $[20] !== t6) {
		t7 = {
			barmode: "group",
			hovermode: "x unified",
			xaxis: t3,
			yaxis: {
				title: t5,
				ticksuffix: t6,
				rangemode: "tozero"
			}
		};
		$[19] = t5;
		$[20] = t6;
		$[21] = t7;
	} else t7 = $[21];
	const layout = t7;
	let t8;
	if ($[22] === Symbol.for("react.memo_cache_sentinel")) {
		t8 = ["Percent", "Students"];
		$[22] = t8;
	} else t8 = $[22];
	let t9;
	if ($[23] !== inPercent) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
			choices: t8,
			firstIsOn: inPercent,
			onChange: setInPercent
		});
		$[23] = inPercent;
		$[24] = t9;
	} else t9 = $[24];
	let t10;
	if ($[25] === Symbol.for("react.memo_cache_sentinel")) {
		t10 = ["Lines", "Bars"];
		$[25] = t10;
	} else t10 = $[25];
	let t11;
	if ($[26] !== asLines) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
			choices: t10,
			firstIsOn: asLines,
			onChange: setAsLines
		});
		$[26] = asLines;
		$[27] = t11;
	} else t11 = $[27];
	let t12;
	if ($[28] === Symbol.for("react.memo_cache_sentinel")) {
		t12 = ["Each grade", "At or above"];
		$[28] = t12;
	} else t12 = $[28];
	let t13;
	if ($[29] !== eachGrade) {
		t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
			choices: t12,
			firstIsOn: eachGrade,
			onChange: setEachGrade
		});
		$[29] = eachGrade;
		$[30] = t13;
	} else t13 = $[30];
	let t14;
	if ($[31] !== t11 || $[32] !== t13 || $[33] !== t9) {
		t14 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap gap-2",
			children: [
				t9,
				t11,
				t13
			]
		});
		$[31] = t11;
		$[32] = t13;
		$[33] = t9;
		$[34] = t14;
	} else t14 = $[34];
	let t15;
	if ($[35] !== data || $[36] !== layout) {
		t15 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlotlyChart, {
			data,
			layout,
			className: "h-96"
		});
		$[35] = data;
		$[36] = layout;
		$[37] = t15;
	} else t15 = $[37];
	const t16 = withoutGrades.length > 0 && ` Not shown (no grades yet): ${namesWithoutGrades}.`;
	let t17;
	if ($[38] !== t16) {
		t17 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs text-zinc-500",
			children: ["Out of everyone who got a letter grade or withdrew. Withdrawals (W) are in the table below.", t16]
		});
		$[38] = t16;
		$[39] = t17;
	} else t17 = $[39];
	let t18;
	if ($[40] !== t14 || $[41] !== t15 || $[42] !== t17) {
		t18 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [
				t14,
				t15,
				t17
			]
		});
		$[40] = t14;
		$[41] = t15;
		$[42] = t17;
		$[43] = t18;
	} else t18 = $[43];
	return t18;
}
function _temp2$4(series_1) {
	return series_1.label;
}
function _temp$14(series) {
	return countStudents(series.grades, LETTER_GRADES) > 0;
}
function yAxisTitle(inPercent, atOrAbove) {
	const measure = inPercent ? "% of students" : "Students";
	return atOrAbove ? `${measure} at or above` : measure;
}
//#endregion
//#region src/components/analytics/MedianChart.tsx
function MedianChart(t0) {
	const $ = (0, import_compiler_runtime.c)(22);
	const { seriesData } = t0;
	let bars;
	let t1;
	let t2;
	let t3;
	let t4;
	let t5;
	if ($[0] !== seriesData) {
		t5 = Symbol.for("react.early_return_sentinel");
		bb0: {
			bars = [];
			for (const series of seriesData) {
				const median = medianGrade(series.grades);
				if (median !== null) bars.push({
					series,
					median
				});
			}
			if (bars.length === 0) {
				let t6;
				if ($[7] === Symbol.for("react.memo_cache_sentinel")) {
					t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-zinc-500",
						children: "None of these have grades released yet."
					});
					$[7] = t6;
				} else t6 = $[7];
				t5 = t6;
				break bb0;
			}
			t1 = "bar";
			t2 = bars.map(_temp$13);
			t3 = bars.map(_temp2$3);
			t4 = bars.map(_temp3$1);
		}
		$[0] = seriesData;
		$[1] = bars;
		$[2] = t1;
		$[3] = t2;
		$[4] = t3;
		$[5] = t4;
		$[6] = t5;
	} else {
		bars = $[1];
		t1 = $[2];
		t2 = $[3];
		t3 = $[4];
		t4 = $[5];
		t5 = $[6];
	}
	if (t5 !== Symbol.for("react.early_return_sentinel")) return t5;
	let t6;
	if ($[8] === Symbol.for("react.memo_cache_sentinel")) {
		t6 = {
			color: "#f4f4f5",
			size: 15
		};
		$[8] = t6;
	} else t6 = $[8];
	let t7;
	if ($[9] !== bars) {
		t7 = { color: bars.map(_temp4) };
		$[9] = bars;
		$[10] = t7;
	} else t7 = $[10];
	let t8;
	if ($[11] !== t1 || $[12] !== t2 || $[13] !== t3 || $[14] !== t4 || $[15] !== t7) {
		t8 = [{
			type: t1,
			x: t2,
			y: t3,
			text: t4,
			textposition: "outside",
			cliponaxis: false,
			textfont: t6,
			marker: t7,
			hovertemplate: "%{x}<br>Median Grade %{text}<extra></extra>"
		}];
		$[11] = t1;
		$[12] = t2;
		$[13] = t3;
		$[14] = t4;
		$[15] = t7;
		$[16] = t8;
	} else t8 = $[16];
	const data = t8;
	let t10;
	let t9;
	if ($[17] === Symbol.for("react.memo_cache_sentinel")) {
		t9 = {
			l: 16,
			r: 16,
			t: 32,
			b: 56
		};
		t10 = { showgrid: false };
		$[17] = t10;
		$[18] = t9;
	} else {
		t10 = $[17];
		t9 = $[18];
	}
	let t11;
	if ($[19] === Symbol.for("react.memo_cache_sentinel")) {
		t11 = {
			showlegend: false,
			hovermode: "closest",
			margin: t9,
			xaxis: t10,
			yaxis: {
				visible: false,
				range: [0, GRADES_WORST_FIRST.length + 1]
			}
		};
		$[19] = t11;
	} else t11 = $[19];
	const layout = t11;
	let t12;
	if ($[20] !== data) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlotlyChart, {
			data,
			layout,
			className: "h-80"
		});
		$[20] = data;
		$[21] = t12;
	} else t12 = $[21];
	return t12;
}
function _temp4(bar_2) {
	return bar_2.series.color;
}
function _temp3$1(bar_1) {
	return bar_1.median;
}
function _temp2$3(bar_0) {
	return gradePosition(bar_0.median);
}
function _temp$13(bar) {
	return bar.series.label;
}
//#endregion
//#region src/components/Reviews.tsx
function Reviews(t0) {
	const $ = (0, import_compiler_runtime.c)(5);
	const { reviews } = t0;
	if (reviews.length === 0) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-zinc-500",
				children: "No reviews on Rate My Professors yet."
			});
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	let t1;
	if ($[1] !== reviews) {
		t1 = reviews.map(_temp$12);
		$[1] = reviews;
		$[2] = t1;
	} else t1 = $[2];
	let t2;
	if ($[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "flex flex-col gap-2",
			children: t1
		});
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	return t2;
}
function _temp$12(review, index) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "flex flex-col gap-1 rounded-xl bg-zinc-800 p-3 text-sm text-zinc-300",
		children: [review.course !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs font-medium text-zinc-500",
			children: review.course
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
			"“",
			review.comment,
			"”"
		] })]
	}, index);
}
//#endregion
//#region src/context/useLookup.ts
var LookupContext = (0, import_react.createContext)(null);
function useLookup() {
	const lookupContext = (0, import_react.useContext)(LookupContext);
	if (lookupContext == null) throw new Error("useLookup must be used inside LookupProvider");
	return lookupContext;
}
//#endregion
//#region src/components/analytics/ProfessorReviews.tsx
function ProfessorReviews(t0) {
	const $ = (0, import_compiler_runtime.c)(9);
	const { seriesData, onOpen } = t0;
	const { professors } = useLookup();
	let t1;
	if ($[0] !== seriesData) {
		const namesWithRepeats = seriesData.map(_temp$11).filter(_temp2$2);
		t1 = new Set(namesWithRepeats);
		$[0] = seriesData;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== t1) {
		t2 = [...t1];
		$[2] = t1;
		$[3] = t2;
	} else t2 = $[3];
	const professorNames = t2;
	if (professorNames.length === 0) {
		let t3;
		if ($[4] === Symbol.for("react.memo_cache_sentinel")) {
			t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-zinc-500",
				children: "Add a professor to see what students say about them."
			});
			$[4] = t3;
		} else t3 = $[4];
		return t3;
	}
	let t3;
	if ($[5] !== onOpen || $[6] !== professorNames || $[7] !== professors) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-col gap-3",
			children: professorNames.map((name_0) => {
				const { rmp } = professors[name_0];
				const openProfessor = () => onOpen({
					type: "professor",
					professorName: name_0
				});
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
					open: true,
					className: "rounded-xl border border-zinc-800 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("summary", {
						className: "cursor-pointer font-medium",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "link",
							onClick: openProfessor,
							children: name_0
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-zinc-400",
							children: [" · ", formatRating("RMP", rmp.rating)]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reviews, { reviews: rmp.reviews })
					})]
				}, name_0);
			})
		});
		$[5] = onOpen;
		$[6] = professorNames;
		$[7] = professors;
		$[8] = t3;
	} else t3 = $[8];
	return t3;
}
function _temp2$2(name) {
	return name !== null;
}
function _temp$11(series) {
	return series.professorName;
}
//#endregion
//#region src/utils/pageForSearch.ts
function pageForSearch(query, results, professors) {
	if (results.length === 0) return null;
	const bestMatches = results.filter((match) => match.score === results[0].score);
	if (bestMatches.some((match) => queryIsCourseCode(query, match.course))) return {
		type: "course",
		courseCode: closestCourse(bestMatches, query, professors)
	};
	const bestMatch = closestName(bestMatches, query);
	const professor = professors[bestMatch.professor];
	const course = findCourse(professor, bestMatch.course);
	const titles = course.offerings.flatMap((offering) => offering.titles);
	const courseText = [course.code, ...titles].join(" ");
	const queryNamesProfessor = queryNamesPerson(query, professor.name);
	const queryNamesCourse = sharesAWord(wordsBesidesName(query, professor.name).join(" "), courseText);
	if (queryNamesProfessor && queryNamesCourse) return {
		type: "class",
		professorName: professor.name,
		courseCode: course.code
	};
	if (queryNamesProfessor) return {
		type: "professor",
		professorName: professor.name
	};
	return {
		type: "course",
		courseCode: closestCourse(bestMatches, query, professors)
	};
}
function withPageFirst(results, page) {
	if (page === null) return results;
	const isOnPage = (match) => {
		if (page.type === "professor") return match.professor === page.professorName;
		if (page.type === "course") return match.course === page.courseCode;
		return match.professor === page.professorName && match.course === page.courseCode;
	};
	return [...results.filter(isOnPage), ...results.filter((match) => !isOnPage(match))];
}
function closestName(matches, query) {
	const extraNameWords = (match) => nameWordsNotSearched(match.professor, query).length;
	return [...matches].sort((first, second) => extraNameWords(first) - extraNameWords(second))[0];
}
function queryIsCourseCode(query, courseCode) {
	return /\d{3}/.test(query) && sharesEveryWord(query, courseCode);
}
function closestCourse(matches, query, professors) {
	const choices = withRenumberedCoursesMerged(courseChoices(matches, query, professors));
	choices.sort((first, second) => Number(second.codeMatches) - Number(first.codeMatches) || distanceGivenSize(first) - distanceGivenSize(second) || second.lastTaught - first.lastTaught);
	return choices[0].code;
}
function distanceGivenSize(choice) {
	return choice.closestTitleDistance - Math.log2(1 + choice.students) / 3;
}
function courseChoices(matches, query, professors) {
	const choices = /* @__PURE__ */ new Map();
	for (const match of matches) {
		const course = findCourse(professors[match.professor], match.course);
		const choice = choices.get(match.course) ?? {
			code: course.code,
			titles: /* @__PURE__ */ new Set(),
			codeMatches: queryIsCourseCode(query, course.code),
			closestTitleDistance: Infinity,
			students: 0,
			lastTaught: 0
		};
		choice.titles.add(course.title);
		choice.closestTitleDistance = Math.min(choice.closestTitleDistance, titleDistance(course.title, query));
		choice.students += countStudents(gradesOf(course.offerings));
		choice.lastTaught = Math.max(choice.lastTaught, lastTaughtRank(course));
		choices.set(match.course, choice);
	}
	return [...choices.values()];
}
function withRenumberedCoursesMerged(choices) {
	const merged = [];
	const newestFirst = [...choices].sort((first, second) => second.lastTaught - first.lastTaught || second.students - first.students);
	for (const choice of newestFirst) {
		const sameCourse = merged.find((kept) => sharesATitle(kept, choice));
		if (sameCourse === void 0) {
			merged.push({
				...choice,
				titles: new Set(choice.titles)
			});
			continue;
		}
		if (choice.codeMatches) sameCourse.codeMatches = true;
		sameCourse.closestTitleDistance = Math.min(sameCourse.closestTitleDistance, choice.closestTitleDistance);
		sameCourse.students += choice.students;
	}
	return merged;
}
function sharesATitle(kept, choice) {
	return [...choice.titles].some((title) => kept.titles.has(title));
}
//#endregion
//#region src/components/analytics/ItemPicker.tsx
function ItemPicker(t0) {
	const $ = (0, import_compiler_runtime.c)(36);
	const { canAddMore, isAdded, onAdd } = t0;
	const { professors, searchIndex } = useLookup();
	const [query, setQuery] = (0, import_react.useState)("");
	let t1;
	if ($[0] !== query || $[1] !== searchIndex) {
		t1 = search(searchIndex, query);
		$[0] = query;
		$[1] = searchIndex;
		$[2] = t1;
	} else t1 = $[2];
	const results = t1;
	let t2;
	if ($[3] !== canAddMore || $[4] !== isAdded || $[5] !== onAdd || $[6] !== professors || $[7] !== query || $[8] !== results) {
		t2 = function handleSubmit(event) {
			event.preventDefault();
			const bestItem = pageForSearch(query, results, professors);
			if (bestItem === null || !canAddMore || isAdded(bestItem)) return;
			onAdd(bestItem);
			setQuery("");
		};
		$[3] = canAddMore;
		$[4] = isAdded;
		$[5] = onAdd;
		$[6] = professors;
		$[7] = query;
		$[8] = results;
		$[9] = t2;
	} else t2 = $[9];
	const handleSubmit = t2;
	let t3;
	if ($[10] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = (event_0) => setQuery(event_0.target.value);
		$[10] = t3;
	} else t3 = $[10];
	let t4;
	if ($[11] !== query) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			value: query,
			onChange: t3,
			className: "w-full rounded-lg bg-zinc-800 px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
			placeholder: "Add a professor, class, or subject"
		});
		$[11] = query;
		$[12] = t4;
	} else t4 = $[12];
	let t5;
	if ($[13] !== handleSubmit || $[14] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
			onSubmit: handleSubmit,
			children: t4
		});
		$[13] = handleSubmit;
		$[14] = t4;
		$[15] = t5;
	} else t5 = $[15];
	let t6;
	if ($[16] !== canAddMore) {
		t6 = !canAddMore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs text-zinc-400",
			children: `That's ${MAX_SERIES}, the most the charts can show. Remove one to add more.`
		});
		$[16] = canAddMore;
		$[17] = t6;
	} else t6 = $[17];
	let t7;
	if ($[18] !== results.length) {
		t7 = results.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs text-zinc-400",
			children: [
				results.length,
				" ",
				results.length === 1 ? "match" : "matches",
				", best first"
			]
		});
		$[18] = results.length;
		$[19] = t7;
	} else t7 = $[19];
	let t8;
	if ($[20] !== canAddMore || $[21] !== isAdded || $[22] !== onAdd || $[23] !== results) {
		let t9;
		if ($[25] !== canAddMore || $[26] !== isAdded || $[27] !== onAdd) {
			t9 = (match) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchChoices, {
				match,
				canAddMore,
				isAdded,
				onAdd
			}, `${match.professor} ${match.course}`);
			$[25] = canAddMore;
			$[26] = isAdded;
			$[27] = onAdd;
			$[28] = t9;
		} else t9 = $[28];
		t8 = results.map(t9);
		$[20] = canAddMore;
		$[21] = isAdded;
		$[22] = onAdd;
		$[23] = results;
		$[24] = t8;
	} else t8 = $[24];
	let t9;
	if ($[29] !== t8) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex max-h-[32rem] flex-col gap-2 overflow-y-auto",
			children: t8
		});
		$[29] = t8;
		$[30] = t9;
	} else t9 = $[30];
	let t10;
	if ($[31] !== t5 || $[32] !== t6 || $[33] !== t7 || $[34] !== t9) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-2",
			children: [
				t5,
				t6,
				t7,
				t9
			]
		});
		$[31] = t5;
		$[32] = t6;
		$[33] = t7;
		$[34] = t9;
		$[35] = t10;
	} else t10 = $[35];
	return t10;
}
function MatchChoices(t0) {
	const $ = (0, import_compiler_runtime.c)(27);
	const { match, canAddMore, isAdded, onAdd } = t0;
	const { professors } = useLookup();
	const t1 = professors[match.professor];
	let t2;
	if ($[0] !== match.course || $[1] !== t1) {
		t2 = findCourse(t1, match.course);
		$[0] = match.course;
		$[1] = t1;
		$[2] = t2;
	} else t2 = $[2];
	const course = t2;
	let t3;
	let t4;
	let t5;
	let t6;
	if ($[3] !== canAddMore || $[4] !== course.code || $[5] !== course.title || $[6] !== isAdded || $[7] !== match.course || $[8] !== match.professor || $[9] !== onAdd) {
		const choices = [
			{
				label: "Professor",
				item: {
					type: "professor",
					professorName: match.professor
				}
			},
			{
				label: "Whole course",
				item: {
					type: "course",
					courseCode: match.course
				}
			},
			{
				label: "This class",
				item: {
					type: "class",
					professorName: match.professor,
					courseCode: match.course
				}
			}
		];
		t5 = "flex flex-col gap-2 rounded-xl bg-zinc-800 p-3";
		let t7;
		if ($[14] !== course.code || $[15] !== course.title) {
			t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-zinc-400",
				children: [
					"· ",
					course.code,
					" ",
					course.title
				]
			});
			$[14] = course.code;
			$[15] = course.title;
			$[16] = t7;
		} else t7 = $[16];
		if ($[17] !== match.professor || $[18] !== t7) {
			t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-sm",
				children: [
					match.professor,
					" ",
					t7
				]
			});
			$[17] = match.professor;
			$[18] = t7;
			$[19] = t6;
		} else t6 = $[19];
		t3 = "flex flex-wrap gap-1";
		t4 = choices.map((choice) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "secondary",
			className: "text-xs",
			disabled: !canAddMore || isAdded(choice.item),
			onClick: () => onAdd(choice.item),
			children: ["+ ", choice.label]
		}, choice.label));
		$[3] = canAddMore;
		$[4] = course.code;
		$[5] = course.title;
		$[6] = isAdded;
		$[7] = match.course;
		$[8] = match.professor;
		$[9] = onAdd;
		$[10] = t3;
		$[11] = t4;
		$[12] = t5;
		$[13] = t6;
	} else {
		t3 = $[10];
		t4 = $[11];
		t5 = $[12];
		t6 = $[13];
	}
	let t7;
	if ($[20] !== t3 || $[21] !== t4) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: t3,
			children: t4
		});
		$[20] = t3;
		$[21] = t4;
		$[22] = t7;
	} else t7 = $[22];
	let t8;
	if ($[23] !== t5 || $[24] !== t6 || $[25] !== t7) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t5,
			children: [t6, t7]
		});
		$[23] = t5;
		$[24] = t6;
		$[25] = t7;
		$[26] = t8;
	} else t8 = $[26];
	return t8;
}
//#endregion
//#region src/components/analytics/AnalyticsMode.tsx
function AnalyticsMode() {
	const $ = (0, import_compiler_runtime.c)(51);
	const { page, professors, searchIndex, openPage, closeAnalytics } = useLookup();
	let t0;
	if ($[0] !== professors || $[1] !== searchIndex) {
		t0 = {
			professors,
			searchIndex
		};
		$[0] = professors;
		$[1] = searchIndex;
		$[2] = t0;
	} else t0 = $[2];
	const gradeData = t0;
	let t1;
	if ($[3] !== gradeData || $[4] !== page) {
		t1 = () => seriesFor(itemsToStartWith(page, gradeData));
		$[3] = gradeData;
		$[4] = page;
		$[5] = t1;
	} else t1 = $[5];
	const [seriesList, setSeriesList] = (0, import_react.useState)(t1);
	const [sidebarWidth] = (0, import_react.useState)(_temp$10);
	const panelRef = (0, import_react.useRef)(null);
	const openingMovement = (0, import_react.useRef)(null);
	const isClosing = (0, import_react.useRef)(false);
	let t2;
	if ($[6] !== gradeData || $[7] !== seriesList) {
		let t3;
		if ($[9] !== gradeData) {
			t3 = (series) => describeSeries(series, gradeData);
			$[9] = gradeData;
			$[10] = t3;
		} else t3 = $[10];
		t2 = seriesList.map(t3);
		$[6] = gradeData;
		$[7] = seriesList;
		$[8] = t2;
	} else t2 = $[8];
	const seriesData = t2;
	let t3;
	let t4;
	if ($[11] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = () => {
			openingMovement.current = slideIn(panelRef.current);
		};
		t4 = [];
		$[11] = t3;
		$[12] = t4;
	} else {
		t3 = $[11];
		t4 = $[12];
	}
	(0, import_react.useEffect)(t3, t4);
	let t5;
	if ($[13] !== closeAnalytics || $[14] !== sidebarWidth) {
		t5 = async function handleClose() {
			if (isClosing.current) return;
			isClosing.current = true;
			await openingMovement.current;
			await slideOut(panelRef.current, sidebarWidth);
			closeAnalytics();
		};
		$[13] = closeAnalytics;
		$[14] = sidebarWidth;
		$[15] = t5;
	} else t5 = $[15];
	const handleClose = t5;
	let t6;
	if ($[16] !== handleClose || $[17] !== openPage) {
		t6 = function openInSidebar(item) {
			openPage(item);
			handleClose();
		};
		$[16] = handleClose;
		$[17] = openPage;
		$[18] = t6;
	} else t6 = $[18];
	const openInSidebar = t6;
	let t7;
	if ($[19] === Symbol.for("react.memo_cache_sentinel")) {
		t7 = function addItem(item_0) {
			setSeriesList((current) => withItemAdded(current, item_0));
		};
		$[19] = t7;
	} else t7 = $[19];
	const addItem = t7;
	let t8;
	if ($[20] === Symbol.for("react.memo_cache_sentinel")) {
		t8 = function removeSeries(key) {
			setSeriesList((current_0) => current_0.filter((series_0) => itemKey(series_0.item) !== key));
		};
		$[20] = t8;
	} else t8 = $[20];
	const removeSeries = t8;
	let t9;
	if ($[21] !== sidebarWidth) {
		t9 = { width: sidebarWidth };
		$[21] = sidebarWidth;
		$[22] = t9;
	} else t9 = $[22];
	let t10;
	if ($[23] === Symbol.for("react.memo_cache_sentinel")) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
			className: "flex items-center gap-3 text-2xl font-bold",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VennIcon, { className: "h-8 w-12 text-orange-500" }), "Analytical Mode"]
		});
		$[23] = t10;
	} else t10 = $[23];
	let t11;
	if ($[24] !== handleClose) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			"data-reveal": true,
			className: "flex items-center justify-between gap-4 opacity-0",
			children: [t10, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: handleClose,
				children: "✕ Close"
			})]
		});
		$[24] = handleClose;
		$[25] = t11;
	} else t11 = $[25];
	let t12;
	if ($[26] === Symbol.for("react.memo_cache_sentinel")) {
		t12 = () => setSeriesList([]);
		$[26] = t12;
	} else t12 = $[26];
	let t13;
	if ($[27] !== openInSidebar || $[28] !== seriesData) {
		t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparingList, {
			seriesData,
			onRemove: removeSeries,
			onClear: t12,
			onOpen: openInSidebar
		});
		$[27] = openInSidebar;
		$[28] = seriesData;
		$[29] = t13;
	} else t13 = $[29];
	const t14 = seriesList.length < MAX_SERIES;
	let t15;
	if ($[30] !== seriesList) {
		t15 = (item_1) => isAdded(seriesList, item_1);
		$[30] = seriesList;
		$[31] = t15;
	} else t15 = $[31];
	let t16;
	if ($[32] !== t14 || $[33] !== t15) {
		t16 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemPicker, {
			canAddMore: t14,
			isAdded: t15,
			onAdd: addItem
		});
		$[32] = t14;
		$[33] = t15;
		$[34] = t16;
	} else t16 = $[34];
	let t17;
	if ($[35] !== t13 || $[36] !== t16) {
		t17 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			"data-reveal": true,
			className: "flex flex-col gap-6 opacity-0",
			children: [t13, t16]
		});
		$[35] = t13;
		$[36] = t16;
		$[37] = t17;
	} else t17 = $[37];
	let t18;
	if ($[38] !== openInSidebar || $[39] !== seriesData) {
		t18 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
			"data-reveal": true,
			className: "flex min-w-0 flex-col gap-8 opacity-0",
			children: seriesData.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-24 text-center text-zinc-500",
				children: "Search on the left to add professors, courses, or one professor's class to compare."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Grade distribution",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeDistributionChart, { seriesData })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Median Grade",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MedianChart, { seriesData })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Side by side",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparisonTable, {
						seriesData,
						onOpen: openInSidebar
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "What students say",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfessorReviews, {
						seriesData,
						onOpen: openInSidebar
					})
				})
			] })
		});
		$[38] = openInSidebar;
		$[39] = seriesData;
		$[40] = t18;
	} else t18 = $[40];
	let t19;
	if ($[41] !== t17 || $[42] !== t18) {
		t19 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-[20rem_1fr]",
			children: [t17, t18]
		});
		$[41] = t17;
		$[42] = t18;
		$[43] = t19;
	} else t19 = $[43];
	let t20;
	if ($[44] === Symbol.for("react.memo_cache_sentinel")) {
		t20 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"data-reveal": true,
			className: "mt-auto opacity-0",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, {})
		});
		$[44] = t20;
	} else t20 = $[44];
	let t21;
	if ($[45] !== t11 || $[46] !== t19) {
		t21 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-h-full flex-col gap-6 p-6",
			children: [
				t11,
				t19,
				t20
			]
		});
		$[45] = t11;
		$[46] = t19;
		$[47] = t21;
	} else t21 = $[47];
	let t22;
	if ($[48] !== t21 || $[49] !== t9) {
		t22 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: panelRef,
			className: "fixed inset-y-0 right-0 overflow-y-auto bg-zinc-900 text-zinc-100",
			style: t9,
			children: t21
		});
		$[48] = t21;
		$[49] = t9;
		$[50] = t22;
	} else t22 = $[50];
	return t22;
}
function _temp$10() {
	return window.innerWidth;
}
async function slideIn(panel) {
	const parts = panel.querySelectorAll("[data-reveal]");
	set(parts, { translateY: 24 });
	const sidebarWidth = panel.offsetWidth;
	await askPageForFullScreen(true);
	await animate(panel, {
		width: [`${sidebarWidth}px`, `${window.innerWidth}px`],
		duration: 500,
		ease: "outQuart"
	});
	panel.style.width = "100%";
	window.dispatchEvent(new Event("resize"));
	animate(parts, {
		opacity: 1,
		translateY: 0,
		delay: stagger(80),
		duration: 400,
		ease: "outQuad"
	});
}
async function slideOut(panel, sidebarWidth) {
	await animate(panel.querySelectorAll("[data-reveal]"), {
		opacity: 0,
		duration: 150
	});
	await animate(panel, {
		width: [`${panel.offsetWidth}px`, `${sidebarWidth}px`],
		duration: 400,
		ease: "inQuart"
	});
	await askPageForFullScreen(false);
}
//#endregion
//#region src/components/BluebookLine.tsx
function BluebookLine(t0) {
	const $ = (0, import_compiler_runtime.c)(4);
	const { bluebook } = t0;
	if (bluebook.sectionCount === 0) return null;
	let t1;
	if ($[0] !== bluebook.instructor) {
		t1 = formatRating("Bluebook", bluebook.instructor);
		$[0] = bluebook.instructor;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-zinc-400",
			children: t1
		});
		$[2] = t1;
		$[3] = t2;
	} else t2 = $[3];
	return t2;
}
//#endregion
//#region src/components/GradeBars.tsx
function GradeBars(t0) {
	const $ = (0, import_compiler_runtime.c)(20);
	const { grades } = t0;
	let t1;
	let t2;
	let t3;
	let t4;
	let t5;
	let t6;
	if ($[0] !== grades) {
		t6 = Symbol.for("react.early_return_sentinel");
		bb0: {
			const shares = gradeShares(grades);
			const tallestPercent = Math.max(...shares.map(_temp$9));
			if (tallestPercent === 0) {
				let t7;
				if ($[7] === Symbol.for("react.memo_cache_sentinel")) {
					t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-zinc-500",
						children: "No grades have been released yet."
					});
					$[7] = t7;
				} else t7 = $[7];
				t6 = t7;
				break bb0;
			}
			const studentCount = countStudents(grades, FINISHED_OR_WITHDREW);
			t4 = "flex flex-col gap-2 rounded-xl bg-zinc-800 p-3";
			let t7;
			if ($[8] !== tallestPercent) {
				t7 = (share_0) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-1 flex-col items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-zinc-400",
							children: formatStudentPercent(share_0.percent)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-16 w-full items-end rounded bg-zinc-700",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full rounded bg-orange-500",
								style: { height: `${share_0.percent / tallestPercent * 100}%` }
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-medium",
							children: share_0.label
						})
					]
				}, share_0.label);
				$[8] = tallestPercent;
				$[9] = t7;
			} else t7 = $[9];
			const t8 = shares.map(t7);
			if ($[10] !== t8) {
				t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2",
					children: t8
				});
				$[10] = t8;
				$[11] = t5;
			} else t5 = $[11];
			t1 = "text-xs text-zinc-400";
			t2 = "Based on ";
			t3 = studentCount.toLocaleString("en-US");
		}
		$[0] = grades;
		$[1] = t1;
		$[2] = t2;
		$[3] = t3;
		$[4] = t4;
		$[5] = t5;
		$[6] = t6;
	} else {
		t1 = $[1];
		t2 = $[2];
		t3 = $[3];
		t4 = $[4];
		t5 = $[5];
		t6 = $[6];
	}
	if (t6 !== Symbol.for("react.early_return_sentinel")) return t6;
	let t7;
	if ($[12] !== t1 || $[13] !== t2 || $[14] !== t3) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: t1,
			children: [
				t2,
				t3,
				" grades"
			]
		});
		$[12] = t1;
		$[13] = t2;
		$[14] = t3;
		$[15] = t7;
	} else t7 = $[15];
	let t8;
	if ($[16] !== t4 || $[17] !== t5 || $[18] !== t7) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t4,
			children: [t5, t7]
		});
		$[16] = t4;
		$[17] = t5;
		$[18] = t7;
		$[19] = t8;
	} else t8 = $[19];
	return t8;
}
function _temp$9(share) {
	return share.percent;
}
//#endregion
//#region src/components/ExternalLink.tsx
function ExternalLink(t0) {
	const $ = (0, import_compiler_runtime.c)(3);
	const { href, children } = t0;
	let t1;
	if ($[0] !== children || $[1] !== href) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
			href,
			target: "_blank",
			rel: "noreferrer",
			className: "text-orange-400 hover:text-orange-300 active:text-orange-200 hover:underline",
			children: [children, " ↗"]
		});
		$[0] = children;
		$[1] = href;
		$[2] = t1;
	} else t1 = $[2];
	return t1;
}
//#endregion
//#region src/components/ProfessorStats.tsx
function ProfessorStats(t0) {
	const $ = (0, import_compiler_runtime.c)(15);
	const { rmp, offerings, medianLabel } = t0;
	let t1;
	if ($[0] !== offerings) {
		t1 = medianGrade(gradesOf(offerings)) ?? "No grades yet";
		$[0] = offerings;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== medianLabel || $[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: medianLabel,
			value: t1
		});
		$[2] = medianLabel;
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== offerings) {
		t3 = averageBluebook(offerings);
		$[5] = offerings;
		$[6] = t3;
	} else t3 = $[6];
	let t4;
	if ($[7] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BluebookStats, { bluebook: t3 });
		$[7] = t3;
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== rmp) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RmpStats, { rmp });
		$[9] = rmp;
		$[10] = t5;
	} else t5 = $[10];
	let t6;
	if ($[11] !== t2 || $[12] !== t4 || $[13] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [
				t2,
				t4,
				t5
			]
		});
		$[11] = t2;
		$[12] = t4;
		$[13] = t5;
		$[14] = t6;
	} else t6 = $[14];
	return t6;
}
function BluebookStats(t0) {
	const $ = (0, import_compiler_runtime.c)(15);
	const { bluebook } = t0;
	if (bluebook.sectionCount === 0) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unavailable, { children: "No Bluebook ratings" });
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	let t1;
	if ($[1] !== bluebook.sectionCount) {
		t1 = formatCount(bluebook.sectionCount, "section");
		$[1] = bluebook.sectionCount;
		$[2] = t1;
	} else t1 = $[2];
	const t2 = `UTSA course evaluations · ${t1}`;
	let t3;
	if ($[3] !== bluebook.instructor) {
		t3 = formatOutOfFive(bluebook.instructor);
		$[3] = bluebook.instructor;
		$[4] = t3;
	} else t3 = $[4];
	let t4;
	if ($[5] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: "Instructor",
			value: t3
		});
		$[5] = t3;
		$[6] = t4;
	} else t4 = $[6];
	let t5;
	if ($[7] !== bluebook.course) {
		t5 = formatOutOfFive(bluebook.course);
		$[7] = bluebook.course;
		$[8] = t5;
	} else t5 = $[8];
	let t6;
	if ($[9] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: "Course",
			value: t5
		});
		$[9] = t5;
		$[10] = t6;
	} else t6 = $[10];
	let t7;
	if ($[11] !== t2 || $[12] !== t4 || $[13] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatGroup, {
			title: "Bluebook",
			detail: t2,
			children: [t4, t6]
		});
		$[11] = t2;
		$[12] = t4;
		$[13] = t6;
		$[14] = t7;
	} else t7 = $[14];
	return t7;
}
function RmpStats(t0) {
	const $ = (0, import_compiler_runtime.c)(20);
	const { rmp } = t0;
	if (rmp.profiles.length === 0) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unavailable, { children: "Not found on Rate My Professors" });
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	let t1;
	if ($[1] !== rmp.profiles) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RmpLinks, { profiles: rmp.profiles });
		$[1] = rmp.profiles;
		$[2] = t1;
	} else t1 = $[2];
	let t2;
	if ($[3] !== rmp.rating) {
		t2 = formatOutOfFive(rmp.rating);
		$[3] = rmp.rating;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: "Rating",
			value: t2
		});
		$[5] = t2;
		$[6] = t3;
	} else t3 = $[6];
	let t4;
	if ($[7] !== rmp.difficulty) {
		t4 = formatOutOfFive(rmp.difficulty);
		$[7] = rmp.difficulty;
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: "Difficulty",
			value: t4
		});
		$[9] = t4;
		$[10] = t5;
	} else t5 = $[10];
	let t6;
	if ($[11] !== rmp.wouldTakeAgainPercent) {
		t6 = formatRatingPercent(rmp.wouldTakeAgainPercent);
		$[11] = rmp.wouldTakeAgainPercent;
		$[12] = t6;
	} else t6 = $[12];
	let t7;
	if ($[13] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
			label: "Would take again",
			value: t6
		});
		$[13] = t6;
		$[14] = t7;
	} else t7 = $[14];
	let t8;
	if ($[15] !== t1 || $[16] !== t3 || $[17] !== t5 || $[18] !== t7) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatGroup, {
			title: "Rate My Professors",
			detail: t1,
			children: [
				t3,
				t5,
				t7
			]
		});
		$[15] = t1;
		$[16] = t3;
		$[17] = t5;
		$[18] = t7;
		$[19] = t8;
	} else t8 = $[19];
	return t8;
}
function RmpLinks(t0) {
	const $ = (0, import_compiler_runtime.c)(6);
	const { profiles } = t0;
	if (profiles.length === 1) {
		let t1;
		if ($[0] !== profiles[0].link) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
				href: profiles[0].link,
				children: "See all ratings"
			});
			$[0] = profiles[0].link;
			$[1] = t1;
		} else t1 = $[1];
		return t1;
	}
	let t1;
	if ($[2] !== profiles) {
		t1 = profiles.map(_temp$8);
		$[2] = profiles;
		$[3] = t1;
	} else t1 = $[3];
	let t2;
	if ($[4] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "flex gap-2",
			children: t1
		});
		$[4] = t1;
		$[5] = t2;
	} else t2 = $[5];
	return t2;
}
function _temp$8(profile) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
		href: profile.link,
		children: profile.department
	}, profile.link);
}
function StatGroup(t0) {
	const $ = (0, import_compiler_runtime.c)(12);
	const { title, detail, children } = t0;
	let t1;
	if ($[0] !== title) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-semibold uppercase tracking-wide text-zinc-400",
			children: title
		});
		$[0] = title;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== detail) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-right text-zinc-500",
			children: detail
		});
		$[2] = detail;
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[4] !== t1 || $[5] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-baseline justify-between gap-2 text-xs",
			children: [t1, t2]
		});
		$[4] = t1;
		$[5] = t2;
		$[6] = t3;
	} else t3 = $[6];
	let t4;
	if ($[7] !== children) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid auto-cols-fr grid-flow-col gap-2",
			children
		});
		$[7] = children;
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== t3 || $[10] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-1.5",
			children: [t3, t4]
		});
		$[9] = t3;
		$[10] = t4;
		$[11] = t5;
	} else t5 = $[11];
	return t5;
}
function Stat(t0) {
	const $ = (0, import_compiler_runtime.c)(7);
	const { label, value } = t0;
	let t1;
	if ($[0] !== label) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs text-zinc-400",
			children: label
		});
		$[0] = label;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== value) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-lg font-semibold",
			children: value
		});
		$[2] = value;
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[4] !== t1 || $[5] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col rounded-xl bg-zinc-800 p-3",
			children: [t1, t2]
		});
		$[4] = t1;
		$[5] = t2;
		$[6] = t3;
	} else t3 = $[6];
	return t3;
}
function Unavailable(t0) {
	const $ = (0, import_compiler_runtime.c)(2);
	const { children } = t0;
	let t1;
	if ($[0] !== children) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-zinc-500",
			children
		});
		$[0] = children;
		$[1] = t1;
	} else t1 = $[1];
	return t1;
}
//#endregion
//#region src/components/SyllabusLinks.tsx
function SyllabusLinks(t0) {
	const $ = (0, import_compiler_runtime.c)(5);
	const { syllabi } = t0;
	if (syllabi.length === 0) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm text-zinc-500",
				children: "No syllabus on Simple Syllabus"
			});
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	let t1;
	if ($[1] !== syllabi) {
		t1 = syllabi.map(_temp$7);
		$[1] = syllabi;
		$[2] = t1;
	} else t1 = $[2];
	let t2;
	if ($[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap gap-x-3 gap-y-1 text-sm",
			children: t1
		});
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	return t2;
}
function _temp$7(syllabus) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ExternalLink, {
		href: syllabus.link,
		children: [
			"Section ",
			syllabus.section,
			" syllabus"
		]
	}, syllabus.section);
}
function LatestSyllabus(t0) {
	const $ = (0, import_compiler_runtime.c)(9);
	const { offering, teacher } = t0;
	if (offering === void 0) {
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm text-zinc-500",
				children: "No syllabus on Simple Syllabus"
			});
			$[0] = t1;
		} else t1 = $[0];
		return t1;
	}
	let t1;
	if ($[1] !== offering.semester) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: offering.semester
		});
		$[1] = offering.semester;
		$[2] = t1;
	} else t1 = $[2];
	let t2;
	if ($[3] !== offering.syllabi) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyllabusLinks, { syllabi: offering.syllabi });
		$[3] = offering.syllabi;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== t1 || $[6] !== t2 || $[7] !== teacher) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-start gap-1 rounded-xl bg-zinc-800 p-3",
			children: [
				t1,
				teacher,
				t2
			]
		});
		$[5] = t1;
		$[6] = t2;
		$[7] = teacher;
		$[8] = t3;
	} else t3 = $[8];
	return t3;
}
//#endregion
//#region src/components/ClassPage.tsx
function ClassPage(t0) {
	const $ = (0, import_compiler_runtime.c)(71);
	const { professorName, courseCode } = t0;
	const { professors, openProfessor, openCourse } = useLookup();
	const professor = professors[professorName];
	let t1;
	if ($[0] !== courseCode || $[1] !== professor) {
		t1 = findCourse(professor, courseCode);
		$[0] = courseCode;
		$[1] = professor;
		$[2] = t1;
	} else t1 = $[2];
	const course = t1;
	let t2;
	if ($[3] !== course.code || $[4] !== openCourse) {
		t2 = () => openCourse(course.code);
		$[3] = course.code;
		$[4] = openCourse;
		$[5] = t2;
	} else t2 = $[5];
	let t3;
	if ($[6] !== course.code || $[7] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "link",
			onClick: t2,
			children: course.code
		});
		$[6] = course.code;
		$[7] = t2;
		$[8] = t3;
	} else t3 = $[8];
	let t4;
	if ($[9] !== course.title || $[10] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
			className: "text-2xl font-bold",
			children: [
				t3,
				" ",
				"· ",
				course.title
			]
		});
		$[9] = course.title;
		$[10] = t3;
		$[11] = t4;
	} else t4 = $[11];
	let t5;
	if ($[12] !== openProfessor || $[13] !== professor.name) {
		t5 = () => openProfessor(professor.name);
		$[12] = openProfessor;
		$[13] = professor.name;
		$[14] = t5;
	} else t5 = $[14];
	let t6;
	if ($[15] !== professor.name || $[16] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-zinc-400",
			children: [
				"with",
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "link",
					onClick: t5,
					children: professor.name
				})
			]
		});
		$[15] = professor.name;
		$[16] = t5;
		$[17] = t6;
	} else t6 = $[17];
	let t7;
	if ($[18] !== t4 || $[19] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-start",
			children: [t4, t6]
		});
		$[18] = t4;
		$[19] = t6;
		$[20] = t7;
	} else t7 = $[20];
	const t8 = `Median Grade in ${course.code}`;
	let t9;
	if ($[21] !== course.offerings || $[22] !== professor.rmp || $[23] !== t8) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfessorStats, {
			rmp: professor.rmp,
			offerings: course.offerings,
			medianLabel: t8
		});
		$[21] = course.offerings;
		$[22] = professor.rmp;
		$[23] = t8;
		$[24] = t9;
	} else t9 = $[24];
	let t10;
	if ($[25] !== course.offerings) {
		t10 = course.offerings.find(_temp$6);
		$[25] = course.offerings;
		$[26] = t10;
	} else t10 = $[26];
	let t11;
	if ($[27] !== t10) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "Latest syllabus",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LatestSyllabus, { offering: t10 })
		});
		$[27] = t10;
		$[28] = t11;
	} else t11 = $[28];
	const t12 = `Grades in ${course.code}`;
	let t13;
	if ($[29] !== course.offerings) {
		t13 = gradesOf(course.offerings);
		$[29] = course.offerings;
		$[30] = t13;
	} else t13 = $[30];
	let t14;
	if ($[31] !== t13) {
		t14 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeBars, { grades: t13 });
		$[31] = t13;
		$[32] = t14;
	} else t14 = $[32];
	let t15;
	if ($[33] !== t12 || $[34] !== t14) {
		t15 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: t12,
			children: t14
		});
		$[33] = t12;
		$[34] = t14;
		$[35] = t15;
	} else t15 = $[35];
	let t16;
	if ($[36] !== course.code || $[37] !== professor.rmp.reviews) {
		t16 = thisCourseFirst(professor.rmp.reviews, course.code);
		$[36] = course.code;
		$[37] = professor.rmp.reviews;
		$[38] = t16;
	} else t16 = $[38];
	let t17;
	if ($[39] !== t16) {
		t17 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "What students say",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reviews, { reviews: t16 })
		});
		$[39] = t16;
		$[40] = t17;
	} else t17 = $[40];
	let t18;
	if ($[41] !== course.offerings || $[42] !== course.title) {
		let t19;
		if ($[44] !== course.title) {
			t19 = (offering_0) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SemesterRow, {
				offering: offering_0,
				courseTitle: course.title
			}, offering_0.semester);
			$[44] = course.title;
			$[45] = t19;
		} else t19 = $[45];
		t18 = course.offerings.map(t19);
		$[41] = course.offerings;
		$[42] = course.title;
		$[43] = t18;
	} else t18 = $[43];
	let t19;
	if ($[46] !== t18) {
		t19 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "Every semester",
			children: t18
		});
		$[46] = t18;
		$[47] = t19;
	} else t19 = $[47];
	let t20;
	if ($[48] !== course.code || $[49] !== openCourse) {
		t20 = () => openCourse(course.code);
		$[48] = course.code;
		$[49] = openCourse;
		$[50] = t20;
	} else t20 = $[50];
	let t21;
	if ($[51] !== course.code || $[52] !== t20) {
		t21 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "link",
			onClick: t20,
			children: ["Compare every professor who teaches ", course.code]
		});
		$[51] = course.code;
		$[52] = t20;
		$[53] = t21;
	} else t21 = $[53];
	let t22;
	if ($[54] !== openProfessor || $[55] !== professor.name) {
		t22 = () => openProfessor(professor.name);
		$[54] = openProfessor;
		$[55] = professor.name;
		$[56] = t22;
	} else t22 = $[56];
	let t23;
	if ($[57] !== professor.name || $[58] !== t22) {
		t23 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "link",
			onClick: t22,
			children: [
				"See all of ",
				professor.name,
				"'s classes"
			]
		});
		$[57] = professor.name;
		$[58] = t22;
		$[59] = t23;
	} else t23 = $[59];
	let t24;
	if ($[60] !== t21 || $[61] !== t23) {
		t24 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-start gap-1",
			children: [t21, t23]
		});
		$[60] = t21;
		$[61] = t23;
		$[62] = t24;
	} else t24 = $[62];
	let t25;
	if ($[63] !== t11 || $[64] !== t15 || $[65] !== t17 || $[66] !== t19 || $[67] !== t24 || $[68] !== t7 || $[69] !== t9) {
		t25 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-5",
			children: [
				t7,
				t9,
				t11,
				t15,
				t17,
				t19,
				t24
			]
		});
		$[63] = t11;
		$[64] = t15;
		$[65] = t17;
		$[66] = t19;
		$[67] = t24;
		$[68] = t7;
		$[69] = t9;
		$[70] = t25;
	} else t25 = $[70];
	return t25;
}
function _temp$6(offering) {
	return offering.syllabi.length > 0;
}
function thisCourseFirst(reviews, courseCode) {
	if (reviews.length < 2) return [...reviews];
	const courseNumber = courseCode.split(" ")[1];
	function isThisCourse(review) {
		return review.course.match(/\d{4}/)?.[0] === courseNumber;
	}
	const ofThisCourse = reviews.filter(isThisCourse);
	const ofOtherCourses = reviews.filter((review) => !isThisCourse(review));
	return [...ofThisCourse, ...ofOtherCourses];
}
function SemesterRow(t0) {
	const $ = (0, import_compiler_runtime.c)(37);
	const { offering, courseTitle } = t0;
	let t1;
	if ($[0] !== offering.grades) {
		t1 = medianGrade(offering.grades);
		$[0] = offering.grades;
		$[1] = t1;
	} else t1 = $[1];
	const median = t1;
	let t2;
	if ($[2] !== offering) {
		t2 = averageBluebook([offering]);
		$[2] = offering;
		$[3] = t2;
	} else t2 = $[3];
	const bluebook = t2;
	let t3;
	let t4;
	let t5;
	let t6;
	let t7;
	if ($[4] !== courseTitle || $[5] !== offering.semester || $[6] !== offering.titles) {
		let t8;
		if ($[12] !== courseTitle) {
			t8 = (title) => title !== courseTitle;
			$[12] = courseTitle;
			$[13] = t8;
		} else t8 = $[13];
		const otherTitles = offering.titles.filter(t8);
		t7 = "flex flex-col gap-1 rounded-xl bg-zinc-800 p-3";
		t6 = "flex items-start justify-between gap-3";
		t3 = "flex flex-col";
		if ($[14] !== offering.semester) {
			t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: offering.semester
			});
			$[14] = offering.semester;
			$[15] = t4;
		} else t4 = $[15];
		t5 = otherTitles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm text-zinc-400",
			children: otherTitles.join(" · ")
		});
		$[4] = courseTitle;
		$[5] = offering.semester;
		$[6] = offering.titles;
		$[7] = t3;
		$[8] = t4;
		$[9] = t5;
		$[10] = t6;
		$[11] = t7;
	} else {
		t3 = $[7];
		t4 = $[8];
		t5 = $[9];
		t6 = $[10];
		t7 = $[11];
	}
	let t8;
	if ($[16] !== t3 || $[17] !== t4 || $[18] !== t5) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t3,
			children: [t4, t5]
		});
		$[16] = t3;
		$[17] = t4;
		$[18] = t5;
		$[19] = t8;
	} else t8 = $[19];
	const t9 = median === null ? "No grades yet" : `Median ${median}`;
	let t10;
	if ($[20] !== t9) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t9 });
		$[20] = t9;
		$[21] = t10;
	} else t10 = $[21];
	let t11;
	if ($[22] !== bluebook) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BluebookLine, { bluebook });
		$[22] = bluebook;
		$[23] = t11;
	} else t11 = $[23];
	let t12;
	if ($[24] !== t10 || $[25] !== t11) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-end text-sm",
			children: [t10, t11]
		});
		$[24] = t10;
		$[25] = t11;
		$[26] = t12;
	} else t12 = $[26];
	let t13;
	if ($[27] !== t12 || $[28] !== t6 || $[29] !== t8) {
		t13 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t6,
			children: [t8, t12]
		});
		$[27] = t12;
		$[28] = t6;
		$[29] = t8;
		$[30] = t13;
	} else t13 = $[30];
	let t14;
	if ($[31] !== offering.syllabi) {
		t14 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyllabusLinks, { syllabi: offering.syllabi });
		$[31] = offering.syllabi;
		$[32] = t14;
	} else t14 = $[32];
	let t15;
	if ($[33] !== t13 || $[34] !== t14 || $[35] !== t7) {
		t15 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t7,
			children: [t13, t14]
		});
		$[33] = t13;
		$[34] = t14;
		$[35] = t7;
		$[36] = t15;
	} else t15 = $[36];
	return t15;
}
//#endregion
//#region src/components/ClassCard.tsx
function ClassCard(t0) {
	const $ = (0, import_compiler_runtime.c)(49);
	const { professor, course, detail } = t0;
	const { openProfessor, openClass } = useLookup();
	let t1;
	if ($[0] !== course.offerings) {
		t1 = medianGrade(gradesOf(course.offerings));
		$[0] = course.offerings;
		$[1] = t1;
	} else t1 = $[1];
	const median = t1;
	let t2;
	let t3;
	let t4;
	let t5;
	let t6;
	let t7;
	if ($[2] !== course.code || $[3] !== course.offerings || $[4] !== detail || $[5] !== median || $[6] !== openClass || $[7] !== openProfessor || $[8] !== professor.name) {
		const bluebook = averageBluebook(course.offerings);
		t6 = "flex items-center justify-between gap-3 rounded-xl bg-zinc-800 p-3";
		let t8;
		if ($[15] !== openProfessor || $[16] !== professor.name) {
			t8 = () => openProfessor(professor.name);
			$[15] = openProfessor;
			$[16] = professor.name;
			$[17] = t8;
		} else t8 = $[17];
		let t9;
		if ($[18] !== professor.name || $[19] !== t8) {
			t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "link",
				className: "font-medium",
				onClick: t8,
				children: professor.name
			});
			$[18] = professor.name;
			$[19] = t8;
			$[20] = t9;
		} else t9 = $[20];
		let t10;
		if ($[21] !== course.code || $[22] !== openClass || $[23] !== professor.name) {
			t10 = () => openClass(professor.name, course.code);
			$[21] = course.code;
			$[22] = openClass;
			$[23] = professor.name;
			$[24] = t10;
		} else t10 = $[24];
		let t11;
		if ($[25] !== detail || $[26] !== t10) {
			t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "link",
				className: "text-sm",
				onClick: t10,
				children: detail
			});
			$[25] = detail;
			$[26] = t10;
			$[27] = t11;
		} else t11 = $[27];
		if ($[28] !== t11 || $[29] !== t9) {
			t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-start gap-0.5",
				children: [t9, t11]
			});
			$[28] = t11;
			$[29] = t9;
			$[30] = t7;
		} else t7 = $[30];
		t4 = "flex shrink-0 flex-col items-end text-sm";
		const t12 = median ?? "—";
		if ($[31] !== t12) {
			t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Median ", t12] });
			$[31] = t12;
			$[32] = t5;
		} else t5 = $[32];
		t2 = "text-zinc-400";
		t3 = formatRating("Bluebook", bluebook.instructor);
		$[2] = course.code;
		$[3] = course.offerings;
		$[4] = detail;
		$[5] = median;
		$[6] = openClass;
		$[7] = openProfessor;
		$[8] = professor.name;
		$[9] = t2;
		$[10] = t3;
		$[11] = t4;
		$[12] = t5;
		$[13] = t6;
		$[14] = t7;
	} else {
		t2 = $[9];
		t3 = $[10];
		t4 = $[11];
		t5 = $[12];
		t6 = $[13];
		t7 = $[14];
	}
	let t8;
	if ($[33] !== t2 || $[34] !== t3) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: t2,
			children: t3
		});
		$[33] = t2;
		$[34] = t3;
		$[35] = t8;
	} else t8 = $[35];
	let t9;
	if ($[36] !== professor.rmp.rating) {
		t9 = formatRating("RMP", professor.rmp.rating);
		$[36] = professor.rmp.rating;
		$[37] = t9;
	} else t9 = $[37];
	let t10;
	if ($[38] !== t9) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-zinc-400",
			children: t9
		});
		$[38] = t9;
		$[39] = t10;
	} else t10 = $[39];
	let t11;
	if ($[40] !== t10 || $[41] !== t4 || $[42] !== t5 || $[43] !== t8) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t4,
			children: [
				t5,
				t8,
				t10
			]
		});
		$[40] = t10;
		$[41] = t4;
		$[42] = t5;
		$[43] = t8;
		$[44] = t11;
	} else t11 = $[44];
	let t12;
	if ($[45] !== t11 || $[46] !== t6 || $[47] !== t7) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t6,
			children: [t7, t11]
		});
		$[45] = t11;
		$[46] = t6;
		$[47] = t7;
		$[48] = t12;
	} else t12 = $[48];
	return t12;
}
//#endregion
//#region src/components/CourseStats.tsx
function CourseStats(t0) {
	const $ = (0, import_compiler_runtime.c)(7);
	const { teachers } = t0;
	let t1;
	if ($[0] !== teachers) {
		t1 = medianGrade(gradesOf(teachers.flatMap(_temp$5)));
		$[0] = teachers;
		$[1] = t1;
	} else t1 = $[1];
	const median = t1;
	let t2;
	if ($[2] !== median || $[3] !== teachers) {
		const bluebook = medianBluebook(teachers);
		const rmp = courseRmp(teachers);
		const t3 = median ?? "No grades yet";
		let t4;
		if ($[5] !== t3) {
			t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Median Grade (Every Professor)",
				value: t3
			});
			$[5] = t3;
			$[6] = t4;
		} else t4 = $[6];
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [
				t4,
				bluebook.sectionCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unavailable, { children: "No Bluebook ratings" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatGroup, {
					title: "Bluebook",
					detail: `Median of ${formatCount(bluebook.sectionCount, "section")}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Instructor",
						value: formatOutOfFive(bluebook.instructor)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Course",
						value: formatOutOfFive(bluebook.course)
					})]
				}),
				rmp.professorCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unavailable, { children: "None of its professors are on Rate My Professors" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatGroup, {
					title: "Rate My Professors",
					detail: `Median of ${formatCount(rmp.professorCount, "professor")}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Rating",
							value: formatOutOfFive(rmp.rating)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Difficulty",
							value: formatOutOfFive(rmp.difficulty)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Would take again",
							value: formatRatingPercent(rmp.wouldTakeAgainPercent)
						})
					]
				})
			]
		});
		$[2] = median;
		$[3] = teachers;
		$[4] = t2;
	} else t2 = $[4];
	return t2;
}
function _temp$5(teacher) {
	return teacher.course.offerings;
}
//#endregion
//#region src/components/CoursePage.tsx
function CoursePage(t0) {
	const $ = (0, import_compiler_runtime.c)(29);
	const { courseCode } = t0;
	const { professors, searchIndex, openClass } = useLookup();
	let T0;
	let t1;
	let t2;
	let t3;
	let t4;
	let t5;
	let t6;
	let t7;
	let t8;
	if ($[0] !== courseCode || $[1] !== openClass || $[2] !== professors || $[3] !== searchIndex) {
		t8 = Symbol.for("react.early_return_sentinel");
		bb0: {
			const teachers = teachersOf(courseCode, professors, searchIndex);
			if (teachers.length === 0) {
				let t9;
				if ($[13] !== courseCode) {
					t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "py-12 text-center text-zinc-500",
						children: [
							"No one has taught ",
							courseCode,
							" yet."
						]
					});
					$[13] = courseCode;
					$[14] = t9;
				} else t9 = $[14];
				t8 = t9;
				break bb0;
			}
			const everyonesGrades = gradesOf(teachers.flatMap(_temp$4));
			const name = courseName(teachers);
			const syllabus = latestSyllabus(teachers);
			const syllabusTeacherLink = syllabus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "link",
				className: "text-sm",
				onClick: () => openClass(syllabus.teacher.professor.name, courseCode),
				children: syllabus.teacher.professor.name
			});
			t3 = "flex flex-col gap-5";
			const t9 = name !== null && ` · ${name}`;
			let t10;
			if ($[15] !== courseCode || $[16] !== t9) {
				t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "text-2xl font-bold",
					children: [courseCode, t9]
				});
				$[15] = courseCode;
				$[16] = t9;
				$[17] = t10;
			} else t10 = $[17];
			t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col",
				children: [t10, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-sm text-zinc-400",
					children: [
						teachers.length,
						" ",
						teachers.length === 1 ? "professor has" : "professors have",
						" taught this class",
						name === null && ", each with their own topic"
					]
				})]
			});
			t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CourseStats, { teachers });
			t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Latest syllabus",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LatestSyllabus, {
					offering: syllabus?.offering,
					teacher: syllabusTeacherLink
				})
			});
			t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: `Grades in ${courseCode} (Every Professor)`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeBars, { grades: everyonesGrades })
			});
			T0 = Section;
			t1 = "Professors, most recent first";
			t2 = teachers.map((teacher_0) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClassCard, {
				professor: teacher_0.professor,
				course: teacher_0.course,
				detail: classDetail(teacher_0, name)
			}, teacher_0.professor.name));
		}
		$[0] = courseCode;
		$[1] = openClass;
		$[2] = professors;
		$[3] = searchIndex;
		$[4] = T0;
		$[5] = t1;
		$[6] = t2;
		$[7] = t3;
		$[8] = t4;
		$[9] = t5;
		$[10] = t6;
		$[11] = t7;
		$[12] = t8;
	} else {
		T0 = $[4];
		t1 = $[5];
		t2 = $[6];
		t3 = $[7];
		t4 = $[8];
		t5 = $[9];
		t6 = $[10];
		t7 = $[11];
		t8 = $[12];
	}
	if (t8 !== Symbol.for("react.early_return_sentinel")) return t8;
	let t9;
	if ($[18] !== T0 || $[19] !== t1 || $[20] !== t2) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(T0, {
			title: t1,
			children: t2
		});
		$[18] = T0;
		$[19] = t1;
		$[20] = t2;
		$[21] = t9;
	} else t9 = $[21];
	let t10;
	if ($[22] !== t3 || $[23] !== t4 || $[24] !== t5 || $[25] !== t6 || $[26] !== t7 || $[27] !== t9) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: t3,
			children: [
				t4,
				t5,
				t6,
				t7,
				t9
			]
		});
		$[22] = t3;
		$[23] = t4;
		$[24] = t5;
		$[25] = t6;
		$[26] = t7;
		$[27] = t9;
		$[28] = t10;
	} else t10 = $[28];
	return t10;
}
function _temp$4(teacher) {
	return teacher.course.offerings;
}
function classDetail({ course }, name) {
	const lastTaught = `Last taught ${course.offerings[0].semester}`;
	return course.title === name ? lastTaught : `${course.title} · ${lastTaught}`;
}
//#endregion
//#region src/components/AnalyticsButton.tsx
function AnalyticsButton() {
	const $ = (0, import_compiler_runtime.c)(6);
	const { openAnalytics } = useLookup();
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VennIcon, { className: "h-6 w-9" });
		$[0] = t0;
	} else t0 = $[0];
	let t1;
	if ($[1] !== openAnalytics) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			onClick: openAnalytics,
			"aria-label": "Analytical Mode",
			className: "rounded p-1 text-orange-600 transition-colors hover:text-orange-400 focus-visible:text-orange-400 active:text-orange-300",
			children: t0
		});
		$[1] = openAnalytics;
		$[2] = t1;
	} else t1 = $[2];
	let t2;
	if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-zinc-700 px-2 py-1 text-xs font-medium text-zinc-100 opacity-0 transition-opacity group-hover:opacity-100",
			children: "Analytical Mode"
		});
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[4] !== t1) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "group relative flex",
			children: [t1, t2]
		});
		$[4] = t1;
		$[5] = t3;
	} else t3 = $[5];
	return t3;
}
//#endregion
//#region src/components/Header.tsx
function Header() {
	const $ = (0, import_compiler_runtime.c)(12);
	const { canGoBack, goBack, goHome } = useLookup();
	let t0;
	if ($[0] !== canGoBack || $[1] !== goBack) {
		t0 = canGoBack ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "secondary",
			className: "whitespace-nowrap text-sm",
			onClick: goBack,
			children: "← Back"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "secondary",
			className: "whitespace-nowrap text-sm",
			onClick: closeSidebar,
			children: "✕ Close"
		});
		$[0] = canGoBack;
		$[1] = goBack;
		$[2] = t0;
	} else t0 = $[2];
	let t1;
	if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
			className: "flex items-center gap-2 text-lg font-bold",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: "icons/icon-48.png",
				alt: "",
				className: "size-6 rounded-md"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden min-[380px]:inline",
				children: "RowdySearch"
			})]
		});
		$[3] = t1;
	} else t1 = $[3];
	let t2;
	if ($[4] !== goHome) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "secondary",
			className: "whitespace-nowrap text-sm",
			onClick: goHome,
			children: "Home"
		});
		$[4] = goHome;
		$[5] = t2;
	} else t2 = $[5];
	let t3;
	if ($[6] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnalyticsButton, {});
		$[6] = t3;
	} else t3 = $[6];
	let t4;
	if ($[7] !== t2) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1",
			children: [t2, t3]
		});
		$[7] = t2;
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== t0 || $[10] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between gap-2",
			children: [
				t0,
				t1,
				t4
			]
		});
		$[9] = t0;
		$[10] = t4;
		$[11] = t5;
	} else t5 = $[11];
	return t5;
}
//#endregion
//#region src/components/ProfessorPage.tsx
function ProfessorPage(t0) {
	const $ = (0, import_compiler_runtime.c)(32);
	const { professorName } = t0;
	const { professors } = useLookup();
	const professor = professors[professorName];
	let t1;
	if ($[0] !== professor) {
		t1 = allOfferings(professor);
		$[0] = professor;
		$[1] = t1;
	} else t1 = $[1];
	const offerings = t1;
	let t2;
	if ($[2] !== professor.name) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-2xl font-bold",
			children: professor.name
		});
		$[2] = professor.name;
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[4] !== professor.department) {
		t3 = professor.department !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm text-zinc-400",
			children: formatDepartment(professor.department)
		});
		$[4] = professor.department;
		$[5] = t3;
	} else t3 = $[5];
	let t4;
	if ($[6] !== t2 || $[7] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col",
			children: [t2, t3]
		});
		$[6] = t2;
		$[7] = t3;
		$[8] = t4;
	} else t4 = $[8];
	let t5;
	if ($[9] !== offerings || $[10] !== professor.rmp) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfessorStats, {
			rmp: professor.rmp,
			offerings,
			medianLabel: "Median Grade (All Classes)"
		});
		$[9] = offerings;
		$[10] = professor.rmp;
		$[11] = t5;
	} else t5 = $[11];
	let t6;
	if ($[12] !== offerings) {
		t6 = gradesOf(offerings);
		$[12] = offerings;
		$[13] = t6;
	} else t6 = $[13];
	let t7;
	if ($[14] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "Grades in All Classes",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeBars, { grades: t6 })
		});
		$[14] = t6;
		$[15] = t7;
	} else t7 = $[15];
	const t8 = `Classes (${professor.courses.length})`;
	let t9;
	if ($[16] !== professor.courses || $[17] !== professor.name) {
		let t10;
		if ($[19] !== professor.name) {
			t10 = (course) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CourseRow, {
				professorName: professor.name,
				course
			}, course.code);
			$[19] = professor.name;
			$[20] = t10;
		} else t10 = $[20];
		t9 = professor.courses.map(t10);
		$[16] = professor.courses;
		$[17] = professor.name;
		$[18] = t9;
	} else t9 = $[18];
	let t10;
	if ($[21] !== t8 || $[22] !== t9) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: t8,
			children: t9
		});
		$[21] = t8;
		$[22] = t9;
		$[23] = t10;
	} else t10 = $[23];
	let t11;
	if ($[24] !== professor.rmp.reviews) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "What students say",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reviews, { reviews: professor.rmp.reviews })
		});
		$[24] = professor.rmp.reviews;
		$[25] = t11;
	} else t11 = $[25];
	let t12;
	if ($[26] !== t10 || $[27] !== t11 || $[28] !== t4 || $[29] !== t5 || $[30] !== t7) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-5",
			children: [
				t4,
				t5,
				t7,
				t10,
				t11
			]
		});
		$[26] = t10;
		$[27] = t11;
		$[28] = t4;
		$[29] = t5;
		$[30] = t7;
		$[31] = t12;
	} else t12 = $[31];
	return t12;
}
function CourseRow(t0) {
	const $ = (0, import_compiler_runtime.c)(29);
	const { professorName, course } = t0;
	const { openClass } = useLookup();
	let t1;
	if ($[0] !== course.offerings) {
		t1 = medianGrade(gradesOf(course.offerings));
		$[0] = course.offerings;
		$[1] = t1;
	} else t1 = $[1];
	const median = t1;
	let t2;
	if ($[2] !== course.offerings) {
		t2 = averageBluebook(course.offerings);
		$[2] = course.offerings;
		$[3] = t2;
	} else t2 = $[3];
	const bluebook = t2;
	const semesterCount = course.offerings.length;
	const latestSemester = course.offerings[0].semester;
	let t3;
	if ($[4] !== course.code || $[5] !== openClass || $[6] !== professorName) {
		t3 = () => openClass(professorName, course.code);
		$[4] = course.code;
		$[5] = openClass;
		$[6] = professorName;
		$[7] = t3;
	} else t3 = $[7];
	let t4;
	if ($[8] !== course.code || $[9] !== course.title || $[10] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "link",
			className: "font-medium",
			onClick: t3,
			children: [
				course.code,
				" · ",
				course.title
			]
		});
		$[8] = course.code;
		$[9] = course.title;
		$[10] = t3;
		$[11] = t4;
	} else t4 = $[11];
	const t5 = semesterCount === 1 ? "semester" : "semesters";
	let t6;
	if ($[12] !== latestSemester || $[13] !== semesterCount || $[14] !== t5) {
		t6 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs text-zinc-400",
			children: [
				"Latest ",
				latestSemester,
				" · ",
				semesterCount,
				" ",
				t5
			]
		});
		$[12] = latestSemester;
		$[13] = semesterCount;
		$[14] = t5;
		$[15] = t6;
	} else t6 = $[15];
	let t7;
	if ($[16] !== t4 || $[17] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-start gap-0.5",
			children: [t4, t6]
		});
		$[16] = t4;
		$[17] = t6;
		$[18] = t7;
	} else t7 = $[18];
	const t8 = median ?? "—";
	let t9;
	if ($[19] !== t8) {
		t9 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Median ", t8] });
		$[19] = t8;
		$[20] = t9;
	} else t9 = $[20];
	let t10;
	if ($[21] !== bluebook) {
		t10 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BluebookLine, { bluebook });
		$[21] = bluebook;
		$[22] = t10;
	} else t10 = $[22];
	let t11;
	if ($[23] !== t10 || $[24] !== t9) {
		t11 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 flex-col items-end text-sm",
			children: [t9, t10]
		});
		$[23] = t10;
		$[24] = t9;
		$[25] = t11;
	} else t11 = $[25];
	let t12;
	if ($[26] !== t11 || $[27] !== t7) {
		t12 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-3 rounded-xl bg-zinc-800 p-3",
			children: [t7, t11]
		});
		$[26] = t11;
		$[27] = t7;
		$[28] = t12;
	} else t12 = $[28];
	return t12;
}
//#endregion
//#region src/components/home/ReviewCard.tsx
function ReviewCard() {
	const $ = (0, import_compiler_runtime.c)(2);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: "Enjoying RowdySearch?"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				className: "text-lg leading-none tracking-wider text-amber-400",
				children: "★★★★★"
			})]
		});
		$[0] = t0;
	} else t0 = $[0];
	let t1;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
			href: STORE_REVIEWS_LINK,
			target: "_blank",
			rel: "noreferrer",
			className: "flex flex-col gap-1 rounded-xl bg-zinc-800 p-4 outline-none transition-colors hover:bg-zinc-700 active:bg-zinc-600 focus-visible:ring-2 focus-visible:ring-orange-500",
			children: [t0, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-sm text-zinc-400",
				children: [
					"A quick review on the Chrome Web Store helps other Roadrunners find it.",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-orange-400",
						children: "Write a review ↗"
					})
				]
			})]
		});
		$[1] = t1;
	} else t1 = $[1];
	return t1;
}
//#endregion
//#region src/utils/clipboard.ts
async function copyText(text) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const scratch = document.createElement("textarea");
		scratch.value = text;
		document.body.append(scratch);
		scratch.select();
		const copied = document.execCommand("copy");
		scratch.remove();
		return copied;
	}
}
//#endregion
//#region src/components/home/shareTargets.ts
var SHARE_TITLE = "RowdySearch: grades and ratings for every UTSA professor";
var SHARE_MESSAGE = "Picking UTSA classes? RowdySearch shows every professor's grade distributions, Bluebook and Rate My Professors ratings, and syllabi right on the registration page. It's a free Chrome extension:";
var SHARE_TEXT = `${SHARE_MESSAGE} ${STORE_LINK}`;
var LIGHT_ICON_COLOR = "#d4d4d8";
function withQuery(base, params) {
	return `${base}?${Object.entries(params).map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("&")}`;
}
var SHARE_TARGETS = [
	{
		name: "GroupMe",
		link: "https://web.groupme.com/chats",
		copiesMessage: true,
		icon: {
			color: "#00AFF0",
			path: "M11.1597 6.57419H12.8398V8.16898H11.1597V6.57419ZM18.1997 0H5.80011C3.14898 0 1 2.03979 1 4.55577V16.3243C1 18.8402 3.14898 20.88 5.80011 20.88H9.92715L11.9786 24L14.0306 20.88H18.1997C20.8506 20.88 23 18.8402 23 16.3243V4.55574C23 2.03976 20.8506 0 18.1997 0ZM7.56833 8.16895H9.34755V6.57416H7.56833V4.85447H9.34755V3.16587H11.1597V4.85447H12.8398V3.16587H14.6519V4.85447H16.4308V6.57416H14.6519V8.16895H16.4308V9.88852H14.6519V11.5772H12.8398V9.88852H11.1597V11.5772H9.34755V9.88852H7.56833V8.16895ZM20.3122 13.4321C20.3122 13.4321 17.9202 17.708 12.2406 17.708C12.1619 17.708 12.0843 17.707 12.007 17.7057C11.9299 17.707 11.8522 17.708 11.7737 17.708C6.09416 17.708 3.70211 13.4321 3.70211 13.4321C3.70211 13.4321 3.54729 13.1536 3.54729 12.8534C3.53754 12.6368 3.64915 12.3263 3.9421 12.1433C4.105 12.0417 4.259 11.9914 4.40179 11.9757C5.08566 11.9069 5.48202 12.3295 5.80794 12.8121C6.16788 13.3447 8.24445 15.678 12.007 15.7672C15.7698 15.678 17.8464 13.3447 18.2063 12.8121C18.5322 12.3295 18.9429 11.9062 19.6125 11.9757C19.7553 11.9914 19.9094 12.0417 20.0722 12.1433C20.3652 12.3263 20.4792 12.5839 20.469 12.8532C20.446 13.2494 20.3122 13.4321 20.3122 13.4321Z"
		}
	},
	{
		name: "X",
		link: withQuery("https://x.com/intent/tweet", {
			text: SHARE_MESSAGE,
			url: STORE_LINK
		}),
		icon: {
			color: "#ffffff",
			path: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"
		}
	},
	{
		name: "Reddit",
		link: withQuery("https://www.reddit.com/submit", {
			url: STORE_LINK,
			title: SHARE_TITLE
		}),
		icon: {
			color: "#FF4500",
			path: "M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"
		}
	},
	{
		name: "Instagram",
		link: "https://www.instagram.com/direct/inbox/",
		copiesMessage: true,
		icon: {
			color: "#FF0069",
			path: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"
		}
	},
	{
		name: "Email",
		link: withQuery("mailto:", {
			subject: SHARE_TITLE,
			body: `${SHARE_MESSAGE}\n\n${STORE_LINK}`
		}),
		icon: {
			color: LIGHT_ICON_COLOR,
			path: "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v.4l-10 6.25L2 6.4V6Zm0 2.75V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8.75l-9.47 5.92a1 1 0 0 1-1.06 0L2 8.75Z"
		}
	},
	{
		name: "WhatsApp",
		link: withQuery("https://wa.me/", { text: SHARE_TEXT }),
		icon: {
			color: "#25D366",
			path: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"
		}
	},
	{
		name: "Facebook",
		link: withQuery("https://www.facebook.com/sharer/sharer.php", { u: STORE_LINK }),
		icon: {
			color: "#0866FF",
			path: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
		}
	},
	{
		name: "Discord",
		link: "https://discord.com/channels/@me",
		copiesMessage: true,
		icon: {
			color: "#5865F2",
			path: "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
		}
	},
	{
		name: "Snapchat",
		link: "https://web.snapchat.com/",
		copiesMessage: true,
		icon: {
			color: "#FFFC00",
			path: "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"
		}
	},
	{
		name: "Telegram",
		link: withQuery("https://t.me/share/url", {
			url: STORE_LINK,
			text: SHARE_MESSAGE
		}),
		icon: {
			color: "#26A5E4",
			path: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
		}
	}
];
var MORE_ICON = {
	color: LIGHT_ICON_COLOR,
	path: "M6 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
};
//#endregion
//#region src/components/home/ShareCard.tsx
var STATUS_MESSAGE_MS = 4e3;
var COPIED_LABEL_MS = 2e3;
var HAS_SHARE_MENU = "share" in navigator;
var SHARE_BUTTON_STYLE = "group flex shrink-0 basis-1/5 snap-start flex-col items-center gap-1 text-xs text-zinc-300 outline-none";
function ShareCard() {
	const $ = (0, import_compiler_runtime.c)(8);
	const [message, setMessage] = (0, import_react.useState)("");
	const clearTimer = (0, import_react.useRef)(void 0);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = function showMessage(text) {
			setMessage(text);
			clearTimeout(clearTimer.current);
			clearTimer.current = setTimeout(() => setMessage(""), STATUS_MESSAGE_MS);
		};
		$[0] = t0;
	} else t0 = $[0];
	const showMessage = t0;
	let t1;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-semibold",
				children: "Share RowdySearch"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-zinc-400",
				children: "Know someone picking classes? Send it their way."
			})]
		});
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] === Symbol.for("react.memo_cache_sentinel")) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ScrollingRow, { children: [SHARE_TARGETS.map((target) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareLink, {
			target,
			onMessage: showMessage
		}, target.name)), HAS_SHARE_MENU && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: openShareMenu,
			className: SHARE_BUTTON_STYLE,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareIcon, {
				icon: MORE_ICON,
				children: "More"
			})
		})] });
		$[2] = t2;
	} else t2 = $[2];
	let t3;
	if ($[3] !== message) {
		t3 = message !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			role: "status",
			className: "text-xs text-zinc-400",
			children: message
		});
		$[3] = message;
		$[4] = t3;
	} else t3 = $[4];
	let t4;
	if ($[5] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopyLink, {});
		$[5] = t4;
	} else t4 = $[5];
	let t5;
	if ($[6] !== t3) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "flex flex-col gap-3 rounded-xl bg-zinc-800 p-4",
			children: [
				t1,
				t2,
				t3,
				t4
			]
		});
		$[6] = t3;
		$[7] = t5;
	} else t5 = $[7];
	return t5;
}
function ScrollingRow(t0) {
	const $ = (0, import_compiler_runtime.c)(14);
	const { children } = t0;
	const rowRef = (0, import_react.useRef)(null);
	let t1;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = {
			back: false,
			forward: false
		};
		$[0] = t1;
	} else t1 = $[0];
	const [canScroll, setCanScroll] = (0, import_react.useState)(t1);
	let t2;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t2 = function updateArrows() {
			const row = rowRef.current;
			const canScrollBack = row.scrollLeft > 1;
			const canScrollForward = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
			setCanScroll({
				back: canScrollBack,
				forward: canScrollForward
			});
		};
		$[1] = t2;
	} else t2 = $[1];
	const updateArrows = t2;
	let t3;
	if ($[2] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = function scrollPage(direction) {
			const row_0 = rowRef.current;
			row_0.scrollBy({
				left: direction * row_0.clientWidth,
				behavior: "smooth"
			});
		};
		$[2] = t3;
	} else t3 = $[2];
	const scrollPage = t3;
	let t4;
	if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = [];
		$[3] = t4;
	} else t4 = $[3];
	(0, import_react.useEffect)(updateArrows, t4);
	let t5;
	if ($[4] !== children) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: rowRef,
			onScroll: updateArrows,
			className: "flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]",
			children
		});
		$[4] = children;
		$[5] = t5;
	} else t5 = $[5];
	let t6;
	if ($[6] !== canScroll.back) {
		t6 = canScroll.back && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RowArrow, {
			label: "Fewer share options",
			side: "left",
			onClick: () => scrollPage(-1),
			children: "‹"
		});
		$[6] = canScroll.back;
		$[7] = t6;
	} else t6 = $[7];
	let t7;
	if ($[8] !== canScroll.forward) {
		t7 = canScroll.forward && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RowArrow, {
			label: "More share options",
			side: "right",
			onClick: () => scrollPage(1),
			children: "›"
		});
		$[8] = canScroll.forward;
		$[9] = t7;
	} else t7 = $[9];
	let t8;
	if ($[10] !== t5 || $[11] !== t6 || $[12] !== t7) {
		t8 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "group/row relative",
			children: [
				t5,
				t6,
				t7
			]
		});
		$[10] = t5;
		$[11] = t6;
		$[12] = t7;
		$[13] = t8;
	} else t8 = $[13];
	return t8;
}
function RowArrow(t0) {
	const $ = (0, import_compiler_runtime.c)(5);
	const { label, side, onClick, children } = t0;
	const t1 = `absolute top-[22px] flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-600 pb-0.5 text-xl leading-none text-zinc-100 opacity-0 shadow-lg transition hover:bg-zinc-500 active:bg-zinc-400 focus-visible:opacity-100 group-hover/row:opacity-100 ${side === "left" ? "-left-3" : "-right-3"}`;
	let t2;
	if ($[0] !== children || $[1] !== label || $[2] !== onClick || $[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-label": label,
			onClick,
			className: t1,
			children
		});
		$[0] = children;
		$[1] = label;
		$[2] = onClick;
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	return t2;
}
function ShareLink(t0) {
	const $ = (0, import_compiler_runtime.c)(10);
	const { target, onMessage } = t0;
	let t1;
	if ($[0] !== onMessage || $[1] !== target.name) {
		t1 = async function copyMessage() {
			if (await copyText(SHARE_TEXT)) onMessage(`Message copied. Paste it in ${target.name}.`);
			else onMessage(`Copy the link below and paste it in ${target.name}.`);
		};
		$[0] = onMessage;
		$[1] = target.name;
		$[2] = t1;
	} else t1 = $[2];
	const copyMessage = t1;
	const t2 = target.copiesMessage ? copyMessage : void 0;
	let t3;
	if ($[3] !== target.icon || $[4] !== target.name) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareIcon, {
			icon: target.icon,
			children: target.name
		});
		$[3] = target.icon;
		$[4] = target.name;
		$[5] = t3;
	} else t3 = $[5];
	let t4;
	if ($[6] !== t2 || $[7] !== t3 || $[8] !== target.link) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
			href: target.link,
			target: "_blank",
			rel: "noreferrer",
			onClick: t2,
			className: SHARE_BUTTON_STYLE,
			children: t3
		});
		$[6] = t2;
		$[7] = t3;
		$[8] = target.link;
		$[9] = t4;
	} else t4 = $[9];
	return t4;
}
function ShareIcon(t0) {
	const $ = (0, import_compiler_runtime.c)(8);
	const { icon, children } = t0;
	let t1;
	if ($[0] !== icon.path) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: icon.path });
		$[0] = icon.path;
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== icon.color || $[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "flex size-11 items-center justify-center rounded-full bg-zinc-900 transition-colors group-hover:bg-zinc-700 group-active:bg-zinc-600 group-focus-visible:ring-2 group-focus-visible:ring-orange-500",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				viewBox: "0 0 24 24",
				className: "size-5",
				fill: icon.color,
				"aria-hidden": "true",
				children: t1
			})
		});
		$[2] = icon.color;
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== children || $[6] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [t2, children] });
		$[5] = children;
		$[6] = t2;
		$[7] = t3;
	} else t3 = $[7];
	return t3;
}
async function openShareMenu() {
	try {
		await navigator.share({
			title: SHARE_TITLE,
			text: SHARE_MESSAGE,
			url: STORE_LINK
		});
	} catch {}
}
function CopyLink() {
	const $ = (0, import_compiler_runtime.c)(4);
	const [isCopied, setIsCopied] = (0, import_react.useState)(false);
	const linkRef = (0, import_react.useRef)(null);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = async function copyLink() {
			if (await copyText(STORE_LINK)) {
				setIsCopied(true);
				setTimeout(() => setIsCopied(false), COPIED_LABEL_MS);
			} else linkRef.current.select();
		};
		$[0] = t0;
	} else t0 = $[0];
	const copyLink = t0;
	let t1;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			ref: linkRef,
			readOnly: true,
			value: STORE_LINK,
			"aria-label": "RowdySearch's link",
			onFocus: _temp$3,
			className: "min-w-0 flex-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-zinc-400 outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
		});
		$[1] = t1;
	} else t1 = $[1];
	const t2 = isCopied ? "Copied!" : "Copy link";
	let t3;
	if ($[2] !== t2) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex gap-2",
			children: [t1, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "min-w-24 shrink-0 text-sm",
				onClick: copyLink,
				children: t2
			})]
		});
		$[2] = t2;
		$[3] = t3;
	} else t3 = $[3];
	return t3;
}
function _temp$3(event) {
	return event.target.select();
}
//#endregion
//#region src/components/home/Home.tsx
function Home() {
	const $ = (0, import_compiler_runtime.c)(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-4 text-center text-sm text-zinc-500",
					children: "Search any professor, class, or subject."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareCard, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReviewCard, {})
			]
		});
		$[0] = t0;
	} else t0 = $[0];
	return t0;
}
//#endregion
//#region src/components/SearchPage.tsx
function SearchPage(t0) {
	const $ = (0, import_compiler_runtime.c)(22);
	const { query } = t0;
	const { professors, searchIndex, updateSearch, openPage } = useLookup();
	let pageEnterOpens;
	let t1;
	if ($[0] !== professors || $[1] !== query || $[2] !== searchIndex) {
		const results = search(searchIndex, query);
		pageEnterOpens = pageForSearch(query, results, professors);
		t1 = withPageFirst(results, pageEnterOpens);
		$[0] = professors;
		$[1] = query;
		$[2] = searchIndex;
		$[3] = pageEnterOpens;
		$[4] = t1;
	} else {
		pageEnterOpens = $[3];
		t1 = $[4];
	}
	const resultsInOrder = t1;
	let t2;
	if ($[5] !== openPage || $[6] !== pageEnterOpens) {
		t2 = function handleSubmit(event) {
			event.preventDefault();
			if (pageEnterOpens !== null) openPage(pageEnterOpens);
		};
		$[5] = openPage;
		$[6] = pageEnterOpens;
		$[7] = t2;
	} else t2 = $[7];
	const handleSubmit = t2;
	let t3;
	if ($[8] !== updateSearch) {
		t3 = (event_0) => updateSearch(event_0.target.value);
		$[8] = updateSearch;
		$[9] = t3;
	} else t3 = $[9];
	let t4;
	if ($[10] !== query || $[11] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			autoFocus: true,
			value: query,
			onChange: t3,
			className: "w-full rounded-lg bg-zinc-800 px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
			placeholder: "Professor, class, or subject"
		});
		$[10] = query;
		$[11] = t3;
		$[12] = t4;
	} else t4 = $[12];
	let t5;
	if ($[13] !== handleSubmit || $[14] !== t4) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
			onSubmit: handleSubmit,
			children: t4
		});
		$[13] = handleSubmit;
		$[14] = t4;
		$[15] = t5;
	} else t5 = $[15];
	let t6;
	if ($[16] !== query || $[17] !== resultsInOrder) {
		t6 = query.trim() === "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Home, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchResults, {
			query,
			results: resultsInOrder
		});
		$[16] = query;
		$[17] = resultsInOrder;
		$[18] = t6;
	} else t6 = $[18];
	let t7;
	if ($[19] !== t5 || $[20] !== t6) {
		t7 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [t5, t6]
		});
		$[19] = t5;
		$[20] = t6;
		$[21] = t7;
	} else t7 = $[21];
	return t7;
}
function SearchResults(t0) {
	const $ = (0, import_compiler_runtime.c)(13);
	const { query, results } = t0;
	const { professors } = useLookup();
	if (results.length === 0) {
		let t1;
		if ($[0] !== query) {
			t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "py-12 text-center text-zinc-500",
				children: [
					"No matches for \"",
					query,
					"\"."
				]
			});
			$[0] = query;
			$[1] = t1;
		} else t1 = $[1];
		return t1;
	}
	const t1 = results.length === 1 ? "match" : "matches";
	let t2;
	if ($[2] !== results.length || $[3] !== t1) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-sm text-zinc-400",
			children: [
				results.length,
				" ",
				t1,
				" · press Enter to open the best one"
			]
		});
		$[2] = results.length;
		$[3] = t1;
		$[4] = t2;
	} else t2 = $[4];
	let t3;
	if ($[5] !== professors || $[6] !== results) {
		let t4;
		if ($[8] !== professors) {
			t4 = (match) => {
				const professor = professors[match.professor];
				const course = findCourse(professor, match.course);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClassCard, {
					professor,
					course,
					detail: `${course.code} · ${course.title}`
				}, `${match.professor} ${match.course}`);
			};
			$[8] = professors;
			$[9] = t4;
		} else t4 = $[9];
		t3 = results.map(t4);
		$[5] = professors;
		$[6] = results;
		$[7] = t3;
	} else t3 = $[7];
	let t4;
	if ($[10] !== t2 || $[11] !== t3) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-2",
			children: [t2, t3]
		});
		$[10] = t2;
		$[11] = t3;
		$[12] = t4;
	} else t4 = $[12];
	return t4;
}
//#endregion
//#region src/utils/pageForSection.ts
function pageForSection(section, searchIndex) {
	const name = firstAndLastName(section.instructor);
	const professorMatches = search(searchIndex, name).filter((match) => sharesEveryWord(name, match.professor));
	const classMatch = professorMatches.find((match) => {
		return sharesEveryWord(section.courseCode, match.course);
	});
	if (classMatch) return {
		type: "class",
		professorName: classMatch.professor,
		courseCode: classMatch.course
	};
	if (professorMatches.length > 0) return {
		type: "professor",
		professorName: professorMatches[0].professor
	};
	return {
		type: "course",
		courseCode: section.courseCode
	};
}
function firstAndLastName(instructor) {
	const [lastName, givenNames = ""] = instructor.split(",");
	return `${givenNames.trim().split(" ")[0]} ${lastName}`;
}
//#endregion
//#region src/context/LookupProvider.tsx
var HOME_PAGE = {
	type: "search",
	query: ""
};
function LookupProvider(t0) {
	const $ = (0, import_compiler_runtime.c)(24);
	const { gradeData, children } = t0;
	let t1;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = [HOME_PAGE];
		$[0] = t1;
	} else t1 = $[0];
	const [pages, setPages] = (0, import_react.useState)(t1);
	const [isAnalyticsOpen, setIsAnalyticsOpen] = (0, import_react.useState)(false);
	let t2;
	let t3;
	if ($[1] !== gradeData.searchIndex) {
		t2 = () => {
			const openSectionFromAddress = function openSectionFromAddress() {
				if (window.location.hash === "") return;
				try {
					const page = pageForSection(readSection(window.location.hash.slice(1)), gradeData.searchIndex);
					setPages((openPages) => [...openPages, page]);
					window.scrollTo(0, 0);
				} catch (t4) {
					console.warn("RowdySearch: couldn't open the section in the address.", t4);
				}
				const addressWithoutHash = window.location.pathname + window.location.search;
				window.history.replaceState(null, "", addressWithoutHash);
			};
			openSectionFromAddress();
			window.addEventListener("hashchange", openSectionFromAddress);
			return () => window.removeEventListener("hashchange", openSectionFromAddress);
		};
		t3 = [gradeData.searchIndex];
		$[1] = gradeData.searchIndex;
		$[2] = t2;
		$[3] = t3;
	} else {
		t2 = $[2];
		t3 = $[3];
	}
	(0, import_react.useEffect)(t2, t3);
	let t4;
	if ($[4] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = function changePages(update) {
			setPages(update);
			window.scrollTo(0, 0);
		};
		$[4] = t4;
	} else t4 = $[4];
	const changePages = t4;
	let t5;
	if ($[5] === Symbol.for("react.memo_cache_sentinel")) {
		t5 = function openPage(page_0) {
			changePages((openPages_0) => [...openPages_0, page_0]);
		};
		$[5] = t5;
	} else t5 = $[5];
	const openPage = t5;
	let t6;
	if ($[6] === Symbol.for("react.memo_cache_sentinel")) {
		t6 = function replaceCurrentPage(page_1) {
			setPages((openPages_1) => [...openPages_1.slice(0, -1), page_1]);
		};
		$[6] = t6;
	} else t6 = $[6];
	const replaceCurrentPage = t6;
	let t7;
	if ($[7] === Symbol.for("react.memo_cache_sentinel")) {
		t7 = function goBack() {
			changePages(_temp$2);
		};
		$[7] = t7;
	} else t7 = $[7];
	const goBack = t7;
	let t8;
	if ($[8] === Symbol.for("react.memo_cache_sentinel")) {
		t8 = function goHome() {
			changePages(_temp2$1);
		};
		$[8] = t8;
	} else t8 = $[8];
	const goHome = t8;
	const currentPage = pages[pages.length - 1];
	const t9 = pages.length > 1;
	let t10;
	let t11;
	let t12;
	let t13;
	if ($[9] === Symbol.for("react.memo_cache_sentinel")) {
		t10 = (professorName) => openPage({
			type: "professor",
			professorName
		});
		t11 = (professorName_0, courseCode) => openPage({
			type: "class",
			professorName: professorName_0,
			courseCode
		});
		t12 = (courseCode_0) => openPage({
			type: "course",
			courseCode: courseCode_0
		});
		t13 = (query) => replaceCurrentPage({
			type: "search",
			query
		});
		$[9] = t10;
		$[10] = t11;
		$[11] = t12;
		$[12] = t13;
	} else {
		t10 = $[9];
		t11 = $[10];
		t12 = $[11];
		t13 = $[12];
	}
	let t14;
	let t15;
	if ($[13] === Symbol.for("react.memo_cache_sentinel")) {
		t14 = () => setIsAnalyticsOpen(true);
		t15 = () => setIsAnalyticsOpen(false);
		$[13] = t14;
		$[14] = t15;
	} else {
		t14 = $[13];
		t15 = $[14];
	}
	let t16;
	if ($[15] !== currentPage || $[16] !== gradeData.professors || $[17] !== gradeData.searchIndex || $[18] !== isAnalyticsOpen || $[19] !== t9) {
		t16 = {
			page: currentPage,
			canGoBack: t9,
			goBack,
			goHome,
			openPage,
			openProfessor: t10,
			openClass: t11,
			openCourse: t12,
			updateSearch: t13,
			professors: gradeData.professors,
			searchIndex: gradeData.searchIndex,
			isAnalyticsOpen,
			openAnalytics: t14,
			closeAnalytics: t15
		};
		$[15] = currentPage;
		$[16] = gradeData.professors;
		$[17] = gradeData.searchIndex;
		$[18] = isAnalyticsOpen;
		$[19] = t9;
		$[20] = t16;
	} else t16 = $[20];
	let t17;
	if ($[21] !== children || $[22] !== t16) {
		t17 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LookupContext, {
			value: t16,
			children
		});
		$[21] = children;
		$[22] = t16;
		$[23] = t17;
	} else t17 = $[23];
	return t17;
}
function _temp2$1() {
	return [HOME_PAGE];
}
function _temp$2(openPages_2) {
	return openPages_2.length > 1 ? openPages_2.slice(0, -1) : openPages_2;
}
function readSection(text) {
	const section = JSON.parse(decodeURIComponent(text));
	if (typeof section?.instructor !== "string" || typeof section?.courseCode !== "string") throw new Error(`Not a section: ${text}`);
	return section;
}
//#endregion
//#region src/hooks/useGradeData.ts
var PROFESSORS_URL = "../data/professors.json";
var SLOW_AFTER_MS = 8e3;
var GIVE_UP_AFTER_MS = 2e4;
var RETRY_DELAYS_MS = [1e3, 3e3];
function useGradeData() {
	const $ = (0, import_compiler_runtime.c)(7);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = {
			status: "loading",
			isSlow: false
		};
		$[0] = t0;
	} else t0 = $[0];
	const [state, setState] = (0, import_react.useState)(t0);
	const [tryAgainClicks, setTryAgainClicks] = (0, import_react.useState)(0);
	let t1;
	let t2;
	if ($[1] !== tryAgainClicks) {
		t1 = () => {
			const stop = new AbortController();
			const slowTimer = setTimeout(() => setState({
				status: "loading",
				isSlow: true
			}), SLOW_AFTER_MS);
			loadWithRetries(stop.signal).then((gradeData) => setState({
				status: "ready",
				gradeData
			})).catch((error) => {
				if (stop.signal.aborted) return;
				console.error("RowdySearch: couldn't load the professors.", error);
				setState({
					status: "failed",
					triedByHand: tryAgainClicks > 0
				});
			}).finally(() => clearTimeout(slowTimer));
			return () => {
				stop.abort();
				clearTimeout(slowTimer);
			};
		};
		t2 = [tryAgainClicks];
		$[1] = tryAgainClicks;
		$[2] = t1;
		$[3] = t2;
	} else {
		t1 = $[2];
		t2 = $[3];
	}
	(0, import_react.useEffect)(t1, t2);
	let t3;
	if ($[4] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = function tryAgain() {
			setState({
				status: "loading",
				isSlow: false
			});
			setTryAgainClicks(_temp$1);
		};
		$[4] = t3;
	} else t3 = $[4];
	const tryAgain = t3;
	let t4;
	if ($[5] !== state) {
		t4 = {
			state,
			tryAgain
		};
		$[5] = state;
		$[6] = t4;
	} else t4 = $[6];
	return t4;
}
function _temp$1(count) {
	return count + 1;
}
async function loadWithRetries(signal) {
	for (let retriesSoFar = 0; retriesSoFar < RETRY_DELAYS_MS.length; retriesSoFar++) try {
		return await loadGradeData(signal);
	} catch (error) {
		if (signal.aborted) throw error;
		const tryNumber = `${retriesSoFar + 1} of ${RETRY_DELAYS_MS.length}`;
		console.warn(`RowdySearch: loading the professors failed, trying again (${tryNumber}).`, error);
		await wait(RETRY_DELAYS_MS[retriesSoFar], signal);
	}
	return await loadGradeData(signal);
}
async function loadGradeData(signal) {
	const tookTooLong = AbortSignal.timeout(GIVE_UP_AFTER_MS);
	const stoppedOrTookTooLong = AbortSignal.any([signal, tookTooLong]);
	const response = await fetch(PROFESSORS_URL, { signal: stoppedOrTookTooLong });
	if (!response.ok) throw new Error(`${PROFESSORS_URL} answered ${response.status}`);
	const professors = readProfessors(await response.json());
	if (Object.keys(professors).length === 0) throw new Error(`${PROFESSORS_URL} has no professors in it`);
	return {
		professors,
		searchIndex: buildSearchIndex(professors)
	};
}
function wait(milliseconds, signal) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(resolve, milliseconds);
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			reject(signal.reason);
		}, { once: true });
	});
}
//#endregion
//#region src/App.tsx
function App() {
	const $ = (0, import_compiler_runtime.c)(12);
	const { state, tryAgain } = useGradeData();
	if (state.status === "loading") {
		let t0;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Loading professors..." });
			$[0] = t0;
		} else t0 = $[0];
		let t1;
		if ($[1] !== state.isSlow || $[2] !== tryAgain) {
			t1 = state.isSlow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: "This is taking longer than usual."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				onClick: tryAgain,
				children: "Try again"
			})] });
			$[1] = state.isSlow;
			$[2] = tryAgain;
			$[3] = t1;
		} else t1 = $[3];
		let t2;
		if ($[4] !== t1) {
			t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatusScreen, { children: [t0, t1] });
			$[4] = t1;
			$[5] = t2;
		} else t2 = $[5];
		return t2;
	}
	if (state.status === "failed") {
		let t0;
		if ($[6] !== state.triedByHand || $[7] !== tryAgain) {
			t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusScreen, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Problem, {
				message: "RowdySearch couldn't load its professor data.",
				onRetry: tryAgain,
				offerReload: state.triedByHand
			}) });
			$[6] = state.triedByHand;
			$[7] = tryAgain;
			$[8] = t0;
		} else t0 = $[8];
		return t0;
	}
	let t0;
	if ($[9] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CurrentScreen, {});
		$[9] = t0;
	} else t0 = $[9];
	let t1;
	if ($[10] !== state.gradeData) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LookupProvider, {
			gradeData: state.gradeData,
			children: t0
		});
		$[10] = state.gradeData;
		$[11] = t1;
	} else t1 = $[11];
	return t1;
}
function CurrentScreen() {
	const $ = (0, import_compiler_runtime.c)(9);
	const { page, isAnalyticsOpen } = useLookup();
	if (isAnalyticsOpen) {
		let t0;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
				name: "Analytical Mode",
				fallback: _temp,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnalyticsMode, {})
			});
			$[0] = t0;
		} else t0 = $[0];
		return t0;
	}
	let t0;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Header, {});
		$[1] = t0;
	} else t0 = $[1];
	const t1 = `the ${page.type} page`;
	let t2;
	if ($[2] === Symbol.for("react.memo_cache_sentinel")) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CurrentPage, {});
		$[2] = t2;
	} else t2 = $[2];
	let t3;
	if ($[3] !== page || $[4] !== t1) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
			name: t1,
			resetKey: page,
			fallback: _temp2,
			children: t2
		});
		$[3] = page;
		$[4] = t1;
		$[5] = t3;
	} else t3 = $[5];
	let t4;
	if ($[6] === Symbol.for("react.memo_cache_sentinel")) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, {});
		$[6] = t4;
	} else t4 = $[6];
	let t5;
	if ($[7] !== t3) {
		t5 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-h-screen flex-col gap-4 bg-zinc-900 p-4",
			children: [
				t0,
				t3,
				t4
			]
		});
		$[7] = t3;
		$[8] = t5;
	} else t5 = $[8];
	return t5;
}
function _temp2(retry) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Problem, {
		message: "Something went wrong showing this page.",
		onRetry: retry
	});
}
function _temp() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnalyticsCrashed, {});
}
function AnalyticsCrashed() {
	const $ = (0, import_compiler_runtime.c)(7);
	const { closeAnalytics } = useLookup();
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = [];
		$[0] = t0;
	} else t0 = $[0];
	(0, import_react.useEffect)(_temp3, t0);
	let t1;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Something went wrong in Analytical Mode." });
		$[1] = t1;
	} else t1 = $[1];
	let t2;
	if ($[2] !== closeAnalytics) {
		t2 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: closeAnalytics,
			children: "Back to the sidebar"
		});
		$[2] = closeAnalytics;
		$[3] = t2;
	} else t2 = $[3];
	let t3;
	if ($[4] === Symbol.for("react.memo_cache_sentinel")) {
		t3 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReloadLink, {});
		$[4] = t3;
	} else t3 = $[4];
	let t4;
	if ($[5] !== t2) {
		t4 = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StatusScreen, { children: [
			t1,
			t2,
			t3
		] });
		$[5] = t2;
		$[6] = t4;
	} else t4 = $[6];
	return t4;
}
function _temp3() {
	askPageForFullScreen(false);
}
function CurrentPage() {
	const $ = (0, import_compiler_runtime.c)(9);
	const { page } = useLookup();
	switch (page.type) {
		case "search": {
			let t0;
			if ($[0] !== page.query) {
				t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchPage, { query: page.query });
				$[0] = page.query;
				$[1] = t0;
			} else t0 = $[1];
			return t0;
		}
		case "professor": {
			let t0;
			if ($[2] !== page.professorName) {
				t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfessorPage, { professorName: page.professorName });
				$[2] = page.professorName;
				$[3] = t0;
			} else t0 = $[3];
			return t0;
		}
		case "class": {
			let t0;
			if ($[4] !== page.courseCode || $[5] !== page.professorName) {
				t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClassPage, {
					professorName: page.professorName,
					courseCode: page.courseCode
				});
				$[4] = page.courseCode;
				$[5] = page.professorName;
				$[6] = t0;
			} else t0 = $[6];
			return t0;
		}
		case "course": {
			let t0;
			if ($[7] !== page.courseCode) {
				t0 = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoursePage, { courseCode: page.courseCode });
				$[7] = page.courseCode;
				$[8] = t0;
			} else t0 = $[8];
			return t0;
		}
		default: throw new Error(`Invalid page: ${page}`);
	}
}
//#endregion
//#region src/main.tsx
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.StrictMode, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
	name: "the sidebar",
	fallback: (retry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CrashScreen, { onRetry: retry }),
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {})
}) }));
//#endregion
