import type {
	ExtendedDisplayResult,
	OsPrediction,
	ScreenProps,
	WindowProps,
} from "./types.js";

export function estimateZoomPercent(devicePixelRatio: number): number {
	return Math.round(devicePixelRatio * 100);
}

export function actualViewportSize(
	innerWidth: number,
	innerHeight: number,
	dpr: number,
) {
	const ratio = dpr || 1;
	return {
		actualInnerWidth: Math.round(innerWidth / ratio),
		actualInnerHeight: Math.round(innerHeight / ratio),
	};
}

function resolveOriginAxis(
	windowPos: number,
	windowSize: number,
	screenSize: number,
	avail: number | null,
	display: number | null,
): number {
	const candidates: number[] = [];
	// Firefox exposes screen.left/top as the current display origin and
	// availLeft/availTop as local insets. Chromium exposes only the global
	// availLeft/availTop. Prefer the interpretation whose display contains
	// the window center, since browsers pick the current screen that way.
	if (display !== null && avail !== null)
		candidates.push(display + avail, avail);
	if (display !== null) candidates.push(display);
	if (avail !== null) candidates.push(avail);
	candidates.push(0);
	const unique = [...new Set(candidates)];
	const center = windowPos + (windowSize > 0 ? windowSize / 2 : 0);
	const inside = unique.find(
		(origin) => center >= origin && center < origin + Math.max(screenSize, 0),
	);
	if (inside !== undefined) return inside;
	// No usable origin. Approximate by keeping a display-sized window inside
	// the current screen so the diagram stays attached.
	const maxLocal = Math.max(0, screenSize - windowSize);
	const local = Math.min(Math.max(windowPos, 0), maxLocal);
	return windowPos - local;
}

export function resolveDisplayOrigin(input: {
	initialLeft: number;
	initialTop: number;
	outerWidth: number;
	outerHeight: number;
	width: number;
	height: number;
	availLeft: number | null;
	availTop: number | null;
	displayLeft: number | null;
	displayTop: number | null;
}): { originLeft: number; originTop: number } {
	return {
		originLeft: resolveOriginAxis(
			input.initialLeft,
			input.outerWidth,
			input.width,
			input.availLeft,
			input.displayLeft,
		),
		originTop: resolveOriginAxis(
			input.initialTop,
			input.outerHeight,
			input.height,
			input.availTop,
			input.displayTop,
		),
	};
}

export function detectExtendedDisplay(
	screen: Pick<
		ScreenProps,
		| "originLeft"
		| "originTop"
		| "initialLeft"
		| "initialTop"
		| "width"
		| "height"
	>,
): ExtendedDisplayResult {
	const { originLeft, originTop, initialLeft, initialTop, width, height } =
		screen;
	if (originLeft > 0) {
		return {
			kind: "right",
			title: "Extended display on the right",
			detail: `This display starts at ${originLeft}px from the multi-screen origin.`,
		};
	}
	if (originLeft < 0 || initialLeft < 0) {
		return {
			kind: "left",
			title: "Extended display on the left",
			detail: "Probably on the left extended display.",
		};
	}
	if (originTop < 0 || initialTop < 0) {
		return {
			kind: "top",
			title: "Extended display above",
			detail: "Probably on the top extended display.",
		};
	}
	if (originTop > 0) {
		return {
			kind: "bottom",
			title: "Extended display below",
			detail: `This display starts at ${originTop}px from the multi-screen origin.`,
		};
	}
	if (initialLeft >= width) {
		return {
			kind: "right",
			title: "Extended display on the right",
			detail: `The window starts at ${initialLeft}px from the multi-screen origin.`,
		};
	}
	if (initialTop >= height) {
		return {
			kind: "bottom",
			title: "Extended display below",
			detail: `The window starts at ${initialTop}px from the multi-screen origin.`,
		};
	}
	return {
		kind: "primary",
		title: "Primary display",
		detail: "This window is on the primary display.",
	};
}

const WIN10_DIFFS = new Set([-40, -81, -122, -163, -204, -245, -286, -327]);
const WIN11_DIFFS = new Set([-32, -48, -72]);

export function predictOs(screenHeightdiff: number): OsPrediction | null {
	if (WIN10_DIFFS.has(screenHeightdiff)) {
		return { label: "Windows 10", family: "windows", alignAvailEnd: false };
	}
	if (WIN11_DIFFS.has(screenHeightdiff)) {
		return { label: "Windows 11", family: "windows", alignAvailEnd: false };
	}
	if (screenHeightdiff === -21) {
		return {
			label: "macOS 10.4 to 10.9",
			family: "macos",
			alignAvailEnd: true,
		};
	}
	if (screenHeightdiff === -22) {
		return {
			label: "macOS 10.10 to 10.15",
			family: "macos",
			alignAvailEnd: true,
		};
	}
	if (screenHeightdiff === -24) {
		return {
			label: "macOS 11 and later",
			family: "macos",
			alignAvailEnd: true,
		};
	}
	return null;
}

export function isProbablyVmBySize(
	win: Pick<
		WindowProps,
		"outerWidth" | "outerHeight" | "windowWidthdiff" | "windowHeightdiff"
	>,
	screen: Pick<
		ScreenProps,
		| "availWidth"
		| "availHeight"
		| "width"
		| "height"
		| "screenHeightdiff"
		| "screenWidthdiff"
	>,
): boolean {
	if (win.outerWidth === 0 && win.outerHeight === 0) return true;
	if (
		win.windowWidthdiff <= -150 ||
		win.windowHeightdiff <= -200 ||
		win.windowWidthdiff >= 300
	) {
		return true;
	}
	if (
		win.outerWidth === 800 &&
		win.outerHeight === 600 &&
		screen.availWidth === 800 &&
		screen.availHeight === 600 &&
		screen.width === 800 &&
		screen.height === 600 &&
		screen.screenHeightdiff === 0 &&
		screen.screenWidthdiff === 0
	) {
		return true;
	}
	return false;
}

const VM_RENDERER = [
	/VirtualBox/i,
	/VMware/i,
	/Parallels/i,
	/QEMU/i,
	/Virtual/i,
];

export function isVmRenderer(renderer: string): boolean {
	return VM_RENDERER.some((re) => re.test(renderer));
}

/**
 * Compact signature of everything that changes when the browser window moves
 * between monitors. No event fires for a window move, so the app re-checks
 * this key on an interval and refreshes only when it changes.
 */
export function positionKey(
	win: Pick<WindowProps, "outerWidth" | "outerHeight" | "devicePixelRatio">,
	screen: Pick<
		ScreenProps,
		| "availLeft"
		| "availTop"
		| "displayLeft"
		| "displayTop"
		| "originLeft"
		| "originTop"
		| "availWidth"
		| "availHeight"
		| "width"
		| "height"
		| "initialLeft"
		| "initialTop"
	>,
): string {
	return [
		win.outerWidth,
		win.outerHeight,
		win.devicePixelRatio,
		screen.availLeft,
		screen.availTop,
		screen.displayLeft,
		screen.displayTop,
		screen.originLeft,
		screen.originTop,
		screen.availWidth,
		screen.availHeight,
		screen.width,
		screen.height,
		screen.initialLeft,
		screen.initialTop,
	].join(",");
}
