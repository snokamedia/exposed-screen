import { safeProbe } from "../lib/safe.js";
import { actualViewportSize, resolveDisplayOrigin } from "./heuristics.js";
import type { ScreenProps, WindowProps } from "./types.js";

export function collectWindowProps(): WindowProps {
	const dpr = safeProbe(() => window.devicePixelRatio || 1, 1);
	const { actualInnerWidth, actualInnerHeight } = actualViewportSize(
		window.innerWidth,
		window.innerHeight,
		dpr,
	);
	return {
		menubar: safeProbe(() => window.menubar.visible, false),
		toolbar: safeProbe(() => window.toolbar.visible, false),
		statusbar: safeProbe(() => window.statusbar.visible, false),
		scrollbars: safeProbe(() => window.scrollbars.visible, false),
		personalbar: safeProbe(() => window.personalbar.visible, false),
		locationbar: safeProbe(() => window.locationbar.visible, false),
		innerWidth: window.innerWidth,
		innerHeight: window.innerHeight,
		actualInnerWidth,
		actualInnerHeight,
		outerWidth: window.outerWidth,
		outerHeight: window.outerHeight,
		devicePixelRatio: dpr,
		windowHeightdiff: window.outerHeight - Math.round(window.innerHeight / dpr),
		windowWidthdiff: window.outerWidth - Math.round(window.innerWidth / dpr),
	};
}

export function collectScreenProps(): ScreenProps {
	// Firefox exposes screen.left/top for the current display and reports
	// availLeft/availTop as local insets. Chromium exposes global
	// availLeft/availTop and no screen.left/top on Screen.
	const screenExt = window.screen as Screen & {
		availLeft?: number;
		availTop?: number;
		left?: number;
		top?: number;
	};
	const finiteOrNull = (value: unknown): number | null =>
		typeof value === "number" && Number.isFinite(value) ? value : null;
	const availLeft = safeProbe(() => finiteOrNull(screenExt.availLeft), null);
	const availTop = safeProbe(() => finiteOrNull(screenExt.availTop), null);
	const displayLeft = safeProbe(() => finiteOrNull(screenExt.left), null);
	const displayTop = safeProbe(() => finiteOrNull(screenExt.top), null);
	const initialLeft = safeProbe(
		() => window.screenLeft ?? window.screenX ?? 0,
		0,
	);
	const initialTop = safeProbe(
		() => window.screenTop ?? window.screenY ?? 0,
		0,
	);
	const { originLeft, originTop } = resolveDisplayOrigin({
		initialLeft,
		initialTop,
		outerWidth: window.outerWidth,
		outerHeight: window.outerHeight,
		width: window.screen.width,
		height: window.screen.height,
		availLeft,
		availTop,
		displayLeft,
		displayTop,
	});
	return {
		availWidth: window.screen.availWidth,
		availHeight: window.screen.availHeight,
		width: window.screen.width,
		height: window.screen.height,
		screenHeightdiff: window.screen.availHeight - window.screen.height,
		screenWidthdiff: window.screen.availWidth - window.screen.width,
		initialLeft,
		initialTop,
		availLeft,
		compLeft: initialLeft - originLeft,
		availTop,
		compTop: initialTop - originTop,
		displayLeft,
		displayTop,
		originLeft,
		originTop,
		colorDepth: window.screen.colorDepth,
		pixelDepth: window.screen.pixelDepth,
		orientation: safeProbe(
			() => (screen.orientation ? screen.orientation.type : "Not Available"),
			"Not Available",
		),
	};
}
