
import { i as __require, o as __toESM, r as __exportAll, t as __commonJSMin } from "./rolldown-runtime-JzxLWLgU.js";
import { Ct as recordType, S as UnsupportedSnapshotVersionCliError, St as objectType, _t as coerce, bt as literalType, f as MigrationsOutdatedCliError, gt as booleanType, ht as arrayType, mt as anyType, t as CheckCliError, v as SchemaFilesNotFoundCliError, wt as stringType, xt as numberType, yt as enumType } from "./errors-CwHut8V4.js";
import { M as qi, j as parseArray } from "./grammar-Qq_I-P_H.js";
import { A as stringifyTuplesArray, C as originUUID, M as timezoneSuffixRegexp, N as trimChar, P as wrapWith, T as parseIntervalFields, _ as hasTimeZoneSuffix, a as parseParams, i as numberForTs, j as timeTzRegex, k as stringifyArray, l as parse$1, m as dateExtractRegex, n as escapeForSqlTemplate, p as assertUnreachable, s as hash, u as stringify, w as parseEWKB } from "./grammar-B3vKKcPp.js";
import { t as require_brace_expansion } from "./brace-expansion-CrYG2R9d.js";
import { a as array, n as snapshotValidator$5, o as validator } from "./snapshot-BRqQd68b.js";
import { o as parseEntityKey, t as create } from "./dialect-DzNtZVGv.js";
import { t as createDDL$1 } from "./ddl-m6qC1LhM.js";
import { o as createDDL$2 } from "./versions-jZYzyZXN.js";
import { t as createDDL$3 } from "./ddl-crPXGVny.js";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync } from "fs";
import { dirname, extname, isAbsolute, join, resolve } from "path";
import { randomUUID } from "crypto";
import { parse, pathToFileURL } from "url";
//#region ../node_modules/.pnpm/fs.realpath@1.0.0/node_modules/fs.realpath/old.js
var require_old = /* @__PURE__ */ __commonJSMin(((exports) => {
	var pathModule = __require("path");
	var isWindows = process.platform === "win32";
	var fs$3 = __require("fs");
	var DEBUG = process.env.NODE_DEBUG && /fs/.test(process.env.NODE_DEBUG);
	function rethrow() {
		var callback;
		if (DEBUG) {
			var backtrace = /* @__PURE__ */ new Error();
			callback = debugCallback;
		} else callback = missingCallback;
		return callback;
		function debugCallback(err) {
			if (err) {
				backtrace.message = err.message;
				err = backtrace;
				missingCallback(err);
			}
		}
		function missingCallback(err) {
			if (err) {
				if (process.throwDeprecation) throw err;
				else if (!process.noDeprecation) {
					var msg = "fs: missing callback " + (err.stack || err.message);
					if (process.traceDeprecation) console.trace(msg);
					else console.error(msg);
				}
			}
		}
	}
	function maybeCallback(cb) {
		return typeof cb === "function" ? cb : rethrow();
	}
	pathModule.normalize;
	if (isWindows) var nextPartRe = /(.*?)(?:[\/\\]+|$)/g;
	else var nextPartRe = /(.*?)(?:[\/]+|$)/g;
	if (isWindows) var splitRootRe = /^(?:[a-zA-Z]:|[\\\/]{2}[^\\\/]+[\\\/][^\\\/]+)?[\\\/]*/;
	else var splitRootRe = /^[\/]*/;
	exports.realpathSync = function realpathSync(p, cache) {
		p = pathModule.resolve(p);
		if (cache && Object.prototype.hasOwnProperty.call(cache, p)) return cache[p];
		var original = p, seenLinks = {}, knownHard = {};
		var pos;
		var current;
		var base;
		var previous;
		start();
		function start() {
			var m = splitRootRe.exec(p);
			pos = m[0].length;
			current = m[0];
			base = m[0];
			previous = "";
			if (isWindows && !knownHard[base]) {
				fs$3.lstatSync(base);
				knownHard[base] = true;
			}
		}
		while (pos < p.length) {
			nextPartRe.lastIndex = pos;
			var result = nextPartRe.exec(p);
			previous = current;
			current += result[0];
			base = previous + result[1];
			pos = nextPartRe.lastIndex;
			if (knownHard[base] || cache && cache[base] === base) continue;
			var resolvedLink;
			if (cache && Object.prototype.hasOwnProperty.call(cache, base)) resolvedLink = cache[base];
			else {
				var stat = fs$3.lstatSync(base);
				if (!stat.isSymbolicLink()) {
					knownHard[base] = true;
					if (cache) cache[base] = base;
					continue;
				}
				var linkTarget = null;
				if (!isWindows) {
					var id = stat.dev.toString(32) + ":" + stat.ino.toString(32);
					if (seenLinks.hasOwnProperty(id)) linkTarget = seenLinks[id];
				}
				if (linkTarget === null) {
					fs$3.statSync(base);
					linkTarget = fs$3.readlinkSync(base);
				}
				resolvedLink = pathModule.resolve(previous, linkTarget);
				if (cache) cache[base] = resolvedLink;
				if (!isWindows) seenLinks[id] = linkTarget;
			}
			p = pathModule.resolve(resolvedLink, p.slice(pos));
			start();
		}
		if (cache) cache[original] = p;
		return p;
	};
	exports.realpath = function realpath(p, cache, cb) {
		if (typeof cb !== "function") {
			cb = maybeCallback(cache);
			cache = null;
		}
		p = pathModule.resolve(p);
		if (cache && Object.prototype.hasOwnProperty.call(cache, p)) return process.nextTick(cb.bind(null, null, cache[p]));
		var original = p, seenLinks = {}, knownHard = {};
		var pos;
		var current;
		var base;
		var previous;
		start();
		function start() {
			var m = splitRootRe.exec(p);
			pos = m[0].length;
			current = m[0];
			base = m[0];
			previous = "";
			if (isWindows && !knownHard[base]) fs$3.lstat(base, function(err) {
				if (err) return cb(err);
				knownHard[base] = true;
				LOOP();
			});
			else process.nextTick(LOOP);
		}
		function LOOP() {
			if (pos >= p.length) {
				if (cache) cache[original] = p;
				return cb(null, p);
			}
			nextPartRe.lastIndex = pos;
			var result = nextPartRe.exec(p);
			previous = current;
			current += result[0];
			base = previous + result[1];
			pos = nextPartRe.lastIndex;
			if (knownHard[base] || cache && cache[base] === base) return process.nextTick(LOOP);
			if (cache && Object.prototype.hasOwnProperty.call(cache, base)) return gotResolvedLink(cache[base]);
			return fs$3.lstat(base, gotStat);
		}
		function gotStat(err, stat) {
			if (err) return cb(err);
			if (!stat.isSymbolicLink()) {
				knownHard[base] = true;
				if (cache) cache[base] = base;
				return process.nextTick(LOOP);
			}
			if (!isWindows) {
				var id = stat.dev.toString(32) + ":" + stat.ino.toString(32);
				if (seenLinks.hasOwnProperty(id)) return gotTarget(null, seenLinks[id], base);
			}
			fs$3.stat(base, function(err) {
				if (err) return cb(err);
				fs$3.readlink(base, function(err, target) {
					if (!isWindows) seenLinks[id] = target;
					gotTarget(err, target);
				});
			});
		}
		function gotTarget(err, target, base) {
			if (err) return cb(err);
			var resolvedLink = pathModule.resolve(previous, target);
			if (cache) cache[base] = resolvedLink;
			gotResolvedLink(resolvedLink);
		}
		function gotResolvedLink(resolvedLink) {
			p = pathModule.resolve(resolvedLink, p.slice(pos));
			start();
		}
	};
}));
//#endregion
//#region ../node_modules/.pnpm/fs.realpath@1.0.0/node_modules/fs.realpath/index.js
var require_fs_realpath = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = realpath;
	realpath.realpath = realpath;
	realpath.sync = realpathSync;
	realpath.realpathSync = realpathSync;
	realpath.monkeypatch = monkeypatch;
	realpath.unmonkeypatch = unmonkeypatch;
	var fs$2 = __require("fs");
	var origRealpath = fs$2.realpath;
	var origRealpathSync = fs$2.realpathSync;
	var version = process.version;
	var ok = /^v[0-5]\./.test(version);
	var old = require_old();
	function newError(er) {
		return er && er.syscall === "realpath" && (er.code === "ELOOP" || er.code === "ENOMEM" || er.code === "ENAMETOOLONG");
	}
	function realpath(p, cache, cb) {
		if (ok) return origRealpath(p, cache, cb);
		if (typeof cache === "function") {
			cb = cache;
			cache = null;
		}
		origRealpath(p, cache, function(er, result) {
			if (newError(er)) old.realpath(p, cache, cb);
			else cb(er, result);
		});
	}
	function realpathSync(p, cache) {
		if (ok) return origRealpathSync(p, cache);
		try {
			return origRealpathSync(p, cache);
		} catch (er) {
			if (newError(er)) return old.realpathSync(p, cache);
			else throw er;
		}
	}
	function monkeypatch() {
		fs$2.realpath = realpath;
		fs$2.realpathSync = realpathSync;
	}
	function unmonkeypatch() {
		fs$2.realpath = origRealpath;
		fs$2.realpathSync = origRealpathSync;
	}
}));
//#endregion
//#region ../node_modules/.pnpm/minimatch@5.1.6/node_modules/minimatch/lib/path.js
var require_path = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = typeof process === "object" && process && process.platform === "win32" ? { sep: "\\" } : { sep: "/" };
}));
//#endregion
//#region ../node_modules/.pnpm/minimatch@5.1.6/node_modules/minimatch/minimatch.js
var require_minimatch = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const minimatch = module.exports = (p, pattern, options = {}) => {
		assertValidPattern(pattern);
		if (!options.nocomment && pattern.charAt(0) === "#") return false;
		return new Minimatch(pattern, options).match(p);
	};
	module.exports = minimatch;
	const path = require_path();
	minimatch.sep = path.sep;
	const GLOBSTAR = Symbol("globstar **");
	minimatch.GLOBSTAR = GLOBSTAR;
	const expand = require_brace_expansion();
	const plTypes = {
		"!": {
			open: "(?:(?!(?:",
			close: "))[^/]*?)"
		},
		"?": {
			open: "(?:",
			close: ")?"
		},
		"+": {
			open: "(?:",
			close: ")+"
		},
		"*": {
			open: "(?:",
			close: ")*"
		},
		"@": {
			open: "(?:",
			close: ")"
		}
	};
	const qmark = "[^/]";
	const star = "[^/]*?";
	const twoStarDot = "(?:(?!(?:\\/|^)(?:\\.{1,2})($|\\/)).)*?";
	const twoStarNoDot = "(?:(?!(?:\\/|^)\\.).)*?";
	const charSet = (s) => s.split("").reduce((set, c) => {
		set[c] = true;
		return set;
	}, {});
	const reSpecials = charSet("().*{}+?[]^$\\!");
	const addPatternStartSet = charSet("[.(");
	const slashSplit = /\/+/;
	minimatch.filter = (pattern, options = {}) => (p, i, list) => minimatch(p, pattern, options);
	const ext = (a, b = {}) => {
		const t = {};
		Object.keys(a).forEach((k) => t[k] = a[k]);
		Object.keys(b).forEach((k) => t[k] = b[k]);
		return t;
	};
	minimatch.defaults = (def) => {
		if (!def || typeof def !== "object" || !Object.keys(def).length) return minimatch;
		const orig = minimatch;
		const m = (p, pattern, options) => orig(p, pattern, ext(def, options));
		m.Minimatch = class Minimatch extends orig.Minimatch {
			constructor(pattern, options) {
				super(pattern, ext(def, options));
			}
		};
		m.Minimatch.defaults = (options) => orig.defaults(ext(def, options)).Minimatch;
		m.filter = (pattern, options) => orig.filter(pattern, ext(def, options));
		m.defaults = (options) => orig.defaults(ext(def, options));
		m.makeRe = (pattern, options) => orig.makeRe(pattern, ext(def, options));
		m.braceExpand = (pattern, options) => orig.braceExpand(pattern, ext(def, options));
		m.match = (list, pattern, options) => orig.match(list, pattern, ext(def, options));
		return m;
	};
	minimatch.braceExpand = (pattern, options) => braceExpand(pattern, options);
	const braceExpand = (pattern, options = {}) => {
		assertValidPattern(pattern);
		if (options.nobrace || !/\{(?:(?!\{).)*\}/.test(pattern)) return [pattern];
		return expand(pattern);
	};
	const MAX_PATTERN_LENGTH = 65536;
	const assertValidPattern = (pattern) => {
		if (typeof pattern !== "string") throw new TypeError("invalid pattern");
		if (pattern.length > MAX_PATTERN_LENGTH) throw new TypeError("pattern is too long");
	};
	const SUBPARSE = Symbol("subparse");
	minimatch.makeRe = (pattern, options) => new Minimatch(pattern, options || {}).makeRe();
	minimatch.match = (list, pattern, options = {}) => {
		const mm = new Minimatch(pattern, options);
		list = list.filter((f) => mm.match(f));
		if (mm.options.nonull && !list.length) list.push(pattern);
		return list;
	};
	const globUnescape = (s) => s.replace(/\\(.)/g, "$1");
	const charUnescape = (s) => s.replace(/\\([^-\]])/g, "$1");
	const regExpEscape = (s) => s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
	const braExpEscape = (s) => s.replace(/[[\]\\]/g, "\\$&");
	var Minimatch = class {
		constructor(pattern, options) {
			assertValidPattern(pattern);
			if (!options) options = {};
			this.options = options;
			this.set = [];
			this.pattern = pattern;
			this.windowsPathsNoEscape = !!options.windowsPathsNoEscape || options.allowWindowsEscape === false;
			if (this.windowsPathsNoEscape) this.pattern = this.pattern.replace(/\\/g, "/");
			this.regexp = null;
			this.negate = false;
			this.comment = false;
			this.empty = false;
			this.partial = !!options.partial;
			this.make();
		}
		debug() {}
		make() {
			const pattern = this.pattern;
			const options = this.options;
			if (!options.nocomment && pattern.charAt(0) === "#") {
				this.comment = true;
				return;
			}
			if (!pattern) {
				this.empty = true;
				return;
			}
			this.parseNegate();
			let set = this.globSet = this.braceExpand();
			if (options.debug) this.debug = (...args) => console.error(...args);
			this.debug(this.pattern, set);
			set = this.globParts = set.map((s) => s.split(slashSplit));
			this.debug(this.pattern, set);
			set = set.map((s, si, set) => s.map(this.parse, this));
			this.debug(this.pattern, set);
			set = set.filter((s) => s.indexOf(false) === -1);
			this.debug(this.pattern, set);
			this.set = set;
		}
		parseNegate() {
			if (this.options.nonegate) return;
			const pattern = this.pattern;
			let negate = false;
			let negateOffset = 0;
			for (let i = 0; i < pattern.length && pattern.charAt(i) === "!"; i++) {
				negate = !negate;
				negateOffset++;
			}
			if (negateOffset) this.pattern = pattern.slice(negateOffset);
			this.negate = negate;
		}
		matchOne(file, pattern, partial) {
			var options = this.options;
			this.debug("matchOne", {
				"this": this,
				file,
				pattern
			});
			this.debug("matchOne", file.length, pattern.length);
			for (var fi = 0, pi = 0, fl = file.length, pl = pattern.length; fi < fl && pi < pl; fi++, pi++) {
				this.debug("matchOne loop");
				var p = pattern[pi];
				var f = file[fi];
				this.debug(pattern, p, f);
				/* istanbul ignore if */
				if (p === false) return false;
				if (p === GLOBSTAR) {
					this.debug("GLOBSTAR", [
						pattern,
						p,
						f
					]);
					var fr = fi;
					var pr = pi + 1;
					if (pr === pl) {
						this.debug("** at the end");
						for (; fi < fl; fi++) if (file[fi] === "." || file[fi] === ".." || !options.dot && file[fi].charAt(0) === ".") return false;
						return true;
					}
					while (fr < fl) {
						var swallowee = file[fr];
						this.debug("\nglobstar while", file, fr, pattern, pr, swallowee);
						if (this.matchOne(file.slice(fr), pattern.slice(pr), partial)) {
							this.debug("globstar found match!", fr, fl, swallowee);
							return true;
						} else {
							if (swallowee === "." || swallowee === ".." || !options.dot && swallowee.charAt(0) === ".") {
								this.debug("dot detected!", file, fr, pattern, pr);
								break;
							}
							this.debug("globstar swallow a segment, and continue");
							fr++;
						}
					}
					/* istanbul ignore if */
					if (partial) {
						this.debug("\n>>> no match, partial?", file, fr, pattern, pr);
						if (fr === fl) return true;
					}
					return false;
				}
				var hit;
				if (typeof p === "string") {
					hit = f === p;
					this.debug("string match", p, f, hit);
				} else {
					hit = f.match(p);
					this.debug("pattern match", p, f, hit);
				}
				if (!hit) return false;
			}
			if (fi === fl && pi === pl) return true;
			else if (fi === fl) return partial;
			else if (pi === pl) return fi === fl - 1 && file[fi] === "";
			/* istanbul ignore next */
			throw new Error("wtf?");
		}
		braceExpand() {
			return braceExpand(this.pattern, this.options);
		}
		parse(pattern, isSub) {
			assertValidPattern(pattern);
			const options = this.options;
			if (pattern === "**") {
				if (!options.noglobstar) return GLOBSTAR;
				else pattern = "*";
			}
			if (pattern === "") return "";
			let re = "";
			let hasMagic = false;
			let escaping = false;
			const patternListStack = [];
			const negativeLists = [];
			let stateChar;
			let inClass = false;
			let reClassStart = -1;
			let classStart = -1;
			let cs;
			let pl;
			let sp;
			let dotTravAllowed = pattern.charAt(0) === ".";
			let dotFileAllowed = options.dot || dotTravAllowed;
			const patternStart = () => dotTravAllowed ? "" : dotFileAllowed ? "(?!(?:^|\\/)\\.{1,2}(?:$|\\/))" : "(?!\\.)";
			const subPatternStart = (p) => p.charAt(0) === "." ? "" : options.dot ? "(?!(?:^|\\/)\\.{1,2}(?:$|\\/))" : "(?!\\.)";
			const clearStateChar = () => {
				if (stateChar) {
					switch (stateChar) {
						case "*":
							re += star;
							hasMagic = true;
							break;
						case "?":
							re += qmark;
							hasMagic = true;
							break;
						default: re += "\\" + stateChar;
					}
					this.debug("clearStateChar %j %j", stateChar, re);
					stateChar = false;
				}
			};
			for (let i = 0, c; i < pattern.length && (c = pattern.charAt(i)); i++) {
				this.debug("%s	%s %s %j", pattern, i, re, c);
				if (escaping) {
					/* istanbul ignore next - completely not allowed, even escaped. */
					if (c === "/") return false;
					if (reSpecials[c]) re += "\\";
					re += c;
					escaping = false;
					continue;
				}
				switch (c) {
					/* istanbul ignore next */
					case "/": return false;
					case "\\":
						if (inClass && pattern.charAt(i + 1) === "-") {
							re += c;
							continue;
						}
						clearStateChar();
						escaping = true;
						continue;
					case "?":
					case "*":
					case "+":
					case "@":
					case "!":
						this.debug("%s	%s %s %j <-- stateChar", pattern, i, re, c);
						if (inClass) {
							this.debug("  in class");
							if (c === "!" && i === classStart + 1) c = "^";
							re += c;
							continue;
						}
						this.debug("call clearStateChar %j", stateChar);
						clearStateChar();
						stateChar = c;
						if (options.noext) clearStateChar();
						continue;
					case "(": {
						if (inClass) {
							re += "(";
							continue;
						}
						if (!stateChar) {
							re += "\\(";
							continue;
						}
						const plEntry = {
							type: stateChar,
							start: i - 1,
							reStart: re.length,
							open: plTypes[stateChar].open,
							close: plTypes[stateChar].close
						};
						this.debug(this.pattern, "	", plEntry);
						patternListStack.push(plEntry);
						re += plEntry.open;
						if (plEntry.start === 0 && plEntry.type !== "!") {
							dotTravAllowed = true;
							re += subPatternStart(pattern.slice(i + 1));
						}
						this.debug("plType %j %j", stateChar, re);
						stateChar = false;
						continue;
					}
					case ")": {
						const plEntry = patternListStack[patternListStack.length - 1];
						if (inClass || !plEntry) {
							re += "\\)";
							continue;
						}
						patternListStack.pop();
						clearStateChar();
						hasMagic = true;
						pl = plEntry;
						re += pl.close;
						if (pl.type === "!") negativeLists.push(Object.assign(pl, { reEnd: re.length }));
						continue;
					}
					case "|": {
						const plEntry = patternListStack[patternListStack.length - 1];
						if (inClass || !plEntry) {
							re += "\\|";
							continue;
						}
						clearStateChar();
						re += "|";
						if (plEntry.start === 0 && plEntry.type !== "!") {
							dotTravAllowed = true;
							re += subPatternStart(pattern.slice(i + 1));
						}
						continue;
					}
					case "[":
						clearStateChar();
						if (inClass) {
							re += "\\" + c;
							continue;
						}
						inClass = true;
						classStart = i;
						reClassStart = re.length;
						re += c;
						continue;
					case "]":
						if (i === classStart + 1 || !inClass) {
							re += "\\" + c;
							continue;
						}
						cs = pattern.substring(classStart + 1, i);
						try {
							RegExp("[" + braExpEscape(charUnescape(cs)) + "]");
							re += c;
						} catch (er) {
							re = re.substring(0, reClassStart) + "(?:$.)";
						}
						hasMagic = true;
						inClass = false;
						continue;
					default:
						clearStateChar();
						if (reSpecials[c] && !(c === "^" && inClass)) re += "\\";
						re += c;
				}
			}
			if (inClass) {
				cs = pattern.slice(classStart + 1);
				sp = this.parse(cs, SUBPARSE);
				re = re.substring(0, reClassStart) + "\\[" + sp[0];
				hasMagic = hasMagic || sp[1];
			}
			for (pl = patternListStack.pop(); pl; pl = patternListStack.pop()) {
				let tail;
				tail = re.slice(pl.reStart + pl.open.length);
				this.debug("setting tail", re, pl);
				tail = tail.replace(/((?:\\{2}){0,64})(\\?)\|/g, (_, $1, $2) => {
					/* istanbul ignore else - should already be done */
					if (!$2) $2 = "\\";
					return $1 + $1 + $2 + "|";
				});
				this.debug("tail=%j\n   %s", tail, tail, pl, re);
				const t = pl.type === "*" ? star : pl.type === "?" ? qmark : "\\" + pl.type;
				hasMagic = true;
				re = re.slice(0, pl.reStart) + t + "\\(" + tail;
			}
			clearStateChar();
			if (escaping) re += "\\\\";
			const addPatternStart = addPatternStartSet[re.charAt(0)];
			for (let n = negativeLists.length - 1; n > -1; n--) {
				const nl = negativeLists[n];
				const nlBefore = re.slice(0, nl.reStart);
				const nlFirst = re.slice(nl.reStart, nl.reEnd - 8);
				let nlAfter = re.slice(nl.reEnd);
				const nlLast = re.slice(nl.reEnd - 8, nl.reEnd) + nlAfter;
				const closeParensBefore = nlBefore.split(")").length;
				const openParensBefore = nlBefore.split("(").length - closeParensBefore;
				let cleanAfter = nlAfter;
				for (let i = 0; i < openParensBefore; i++) cleanAfter = cleanAfter.replace(/\)[+*?]?/, "");
				nlAfter = cleanAfter;
				const dollar = nlAfter === "" && isSub !== SUBPARSE ? "(?:$|\\/)" : "";
				re = nlBefore + nlFirst + nlAfter + dollar + nlLast;
			}
			if (re !== "" && hasMagic) re = "(?=.)" + re;
			if (addPatternStart) re = patternStart() + re;
			if (isSub === SUBPARSE) return [re, hasMagic];
			if (options.nocase && !hasMagic) hasMagic = pattern.toUpperCase() !== pattern.toLowerCase();
			if (!hasMagic) return globUnescape(pattern);
			const flags = options.nocase ? "i" : "";
			try {
				return Object.assign(new RegExp("^" + re + "$", flags), {
					_glob: pattern,
					_src: re
				});
			} catch (er) /* istanbul ignore next - should be impossible */ {
				return /* @__PURE__ */ new RegExp("$.");
			}
		}
		makeRe() {
			if (this.regexp || this.regexp === false) return this.regexp;
			const set = this.set;
			if (!set.length) {
				this.regexp = false;
				return this.regexp;
			}
			const options = this.options;
			const twoStar = options.noglobstar ? star : options.dot ? twoStarDot : twoStarNoDot;
			const flags = options.nocase ? "i" : "";
			let re = set.map((pattern) => {
				pattern = pattern.map((p) => typeof p === "string" ? regExpEscape(p) : p === GLOBSTAR ? GLOBSTAR : p._src).reduce((set, p) => {
					if (!(set[set.length - 1] === GLOBSTAR && p === GLOBSTAR)) set.push(p);
					return set;
				}, []);
				pattern.forEach((p, i) => {
					if (p !== GLOBSTAR || pattern[i - 1] === GLOBSTAR) return;
					if (i === 0) {
						if (pattern.length > 1) pattern[i + 1] = "(?:\\/|" + twoStar + "\\/)?" + pattern[i + 1];
						else pattern[i] = twoStar;
					} else if (i === pattern.length - 1) pattern[i - 1] += "(?:\\/|" + twoStar + ")?";
					else {
						pattern[i - 1] += "(?:\\/|\\/" + twoStar + "\\/)" + pattern[i + 1];
						pattern[i + 1] = GLOBSTAR;
					}
				});
				return pattern.filter((p) => p !== GLOBSTAR).join("/");
			}).join("|");
			re = "^(?:" + re + ")$";
			if (this.negate) re = "^(?!" + re + ").*$";
			try {
				this.regexp = new RegExp(re, flags);
			} catch (ex) /* istanbul ignore next - should be impossible */ {
				this.regexp = false;
			}
			return this.regexp;
		}
		match(f, partial = this.partial) {
			this.debug("match", f, this.pattern);
			if (this.comment) return false;
			if (this.empty) return f === "";
			if (f === "/" && partial) return true;
			const options = this.options;
			if (path.sep !== "/") f = f.split(path.sep).join("/");
			f = f.split(slashSplit);
			this.debug(this.pattern, "split", f);
			const set = this.set;
			this.debug(this.pattern, "set", set);
			let filename;
			for (let i = f.length - 1; i >= 0; i--) {
				filename = f[i];
				if (filename) break;
			}
			for (let i = 0; i < set.length; i++) {
				const pattern = set[i];
				let file = f;
				if (options.matchBase && pattern.length === 1) file = [filename];
				if (this.matchOne(file, pattern, partial)) {
					if (options.flipNegate) return true;
					return !this.negate;
				}
			}
			if (options.flipNegate) return false;
			return this.negate;
		}
		static defaults(def) {
			return minimatch.defaults(def).Minimatch;
		}
	};
	minimatch.Minimatch = Minimatch;
}));
//#endregion
//#region ../node_modules/.pnpm/inherits@2.0.4/node_modules/inherits/inherits_browser.js
var require_inherits_browser = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	if (typeof Object.create === "function") module.exports = function inherits(ctor, superCtor) {
		if (superCtor) {
			ctor.super_ = superCtor;
			ctor.prototype = Object.create(superCtor.prototype, { constructor: {
				value: ctor,
				enumerable: false,
				writable: true,
				configurable: true
			} });
		}
	};
	else module.exports = function inherits(ctor, superCtor) {
		if (superCtor) {
			ctor.super_ = superCtor;
			var TempCtor = function() {};
			TempCtor.prototype = superCtor.prototype;
			ctor.prototype = new TempCtor();
			ctor.prototype.constructor = ctor;
		}
	};
}));
//#endregion
//#region ../node_modules/.pnpm/inherits@2.0.4/node_modules/inherits/inherits.js
var require_inherits = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	try {
		var util = __require("util");
		/* istanbul ignore next */
		if (typeof util.inherits !== "function") throw "";
		module.exports = util.inherits;
	} catch (e) {
		/* istanbul ignore next */
		module.exports = require_inherits_browser();
	}
}));
//#endregion
//#region ../node_modules/.pnpm/glob@8.1.0/node_modules/glob/common.js
var require_common = /* @__PURE__ */ __commonJSMin(((exports) => {
	exports.setopts = setopts;
	exports.ownProp = ownProp;
	exports.makeAbs = makeAbs;
	exports.finish = finish;
	exports.mark = mark;
	exports.isIgnored = isIgnored;
	exports.childrenIgnored = childrenIgnored;
	function ownProp(obj, field) {
		return Object.prototype.hasOwnProperty.call(obj, field);
	}
	var fs$1 = __require("fs");
	var path$3 = __require("path");
	var minimatch = require_minimatch();
	var isAbsolute$3 = __require("path").isAbsolute;
	var Minimatch = minimatch.Minimatch;
	function alphasort(a, b) {
		return a.localeCompare(b, "en");
	}
	function setupIgnores(self, options) {
		self.ignore = options.ignore || [];
		if (!Array.isArray(self.ignore)) self.ignore = [self.ignore];
		if (self.ignore.length) self.ignore = self.ignore.map(ignoreMap);
	}
	function ignoreMap(pattern) {
		var gmatcher = null;
		if (pattern.slice(-3) === "/**") gmatcher = new Minimatch(pattern.replace(/(\/\*\*)+$/, ""), { dot: true });
		return {
			matcher: new Minimatch(pattern, { dot: true }),
			gmatcher
		};
	}
	function setopts(self, pattern, options) {
		if (!options) options = {};
		if (options.matchBase && -1 === pattern.indexOf("/")) {
			if (options.noglobstar) throw new Error("base matching requires globstar");
			pattern = "**/" + pattern;
		}
		self.windowsPathsNoEscape = !!options.windowsPathsNoEscape || options.allowWindowsEscape === false;
		if (self.windowsPathsNoEscape) pattern = pattern.replace(/\\/g, "/");
		self.silent = !!options.silent;
		self.pattern = pattern;
		self.strict = options.strict !== false;
		self.realpath = !!options.realpath;
		self.realpathCache = options.realpathCache || Object.create(null);
		self.follow = !!options.follow;
		self.dot = !!options.dot;
		self.mark = !!options.mark;
		self.nodir = !!options.nodir;
		if (self.nodir) self.mark = true;
		self.sync = !!options.sync;
		self.nounique = !!options.nounique;
		self.nonull = !!options.nonull;
		self.nosort = !!options.nosort;
		self.nocase = !!options.nocase;
		self.stat = !!options.stat;
		self.noprocess = !!options.noprocess;
		self.absolute = !!options.absolute;
		self.fs = options.fs || fs$1;
		self.maxLength = options.maxLength || Infinity;
		self.cache = options.cache || Object.create(null);
		self.statCache = options.statCache || Object.create(null);
		self.symlinks = options.symlinks || Object.create(null);
		setupIgnores(self, options);
		self.changedCwd = false;
		var cwd = process.cwd();
		if (!ownProp(options, "cwd")) self.cwd = path$3.resolve(cwd);
		else {
			self.cwd = path$3.resolve(options.cwd);
			self.changedCwd = self.cwd !== cwd;
		}
		self.root = options.root || path$3.resolve(self.cwd, "/");
		self.root = path$3.resolve(self.root);
		self.cwdAbs = isAbsolute$3(self.cwd) ? self.cwd : makeAbs(self, self.cwd);
		self.nomount = !!options.nomount;
		if (process.platform === "win32") {
			self.root = self.root.replace(/\\/g, "/");
			self.cwd = self.cwd.replace(/\\/g, "/");
			self.cwdAbs = self.cwdAbs.replace(/\\/g, "/");
		}
		options.nonegate = true;
		options.nocomment = true;
		self.minimatch = new Minimatch(pattern, options);
		self.options = self.minimatch.options;
	}
	function finish(self) {
		var nou = self.nounique;
		var all = nou ? [] : Object.create(null);
		for (var i = 0, l = self.matches.length; i < l; i++) {
			var matches = self.matches[i];
			if (!matches || Object.keys(matches).length === 0) {
				if (self.nonull) {
					var literal = self.minimatch.globSet[i];
					if (nou) all.push(literal);
					else all[literal] = true;
				}
			} else {
				var m = Object.keys(matches);
				if (nou) all.push.apply(all, m);
				else m.forEach(function(m) {
					all[m] = true;
				});
			}
		}
		if (!nou) all = Object.keys(all);
		if (!self.nosort) all = all.sort(alphasort);
		if (self.mark) {
			for (var i = 0; i < all.length; i++) all[i] = self._mark(all[i]);
			if (self.nodir) all = all.filter(function(e) {
				var notDir = !/\/$/.test(e);
				var c = self.cache[e] || self.cache[makeAbs(self, e)];
				if (notDir && c) notDir = c !== "DIR" && !Array.isArray(c);
				return notDir;
			});
		}
		if (self.ignore.length) all = all.filter(function(m) {
			return !isIgnored(self, m);
		});
		self.found = all;
	}
	function mark(self, p) {
		var abs = makeAbs(self, p);
		var c = self.cache[abs];
		var m = p;
		if (c) {
			var isDir = c === "DIR" || Array.isArray(c);
			var slash = p.slice(-1) === "/";
			if (isDir && !slash) m += "/";
			else if (!isDir && slash) m = m.slice(0, -1);
			if (m !== p) {
				var mabs = makeAbs(self, m);
				self.statCache[mabs] = self.statCache[abs];
				self.cache[mabs] = self.cache[abs];
			}
		}
		return m;
	}
	function makeAbs(self, f) {
		var abs = f;
		if (f.charAt(0) === "/") abs = path$3.join(self.root, f);
		else if (isAbsolute$3(f) || f === "") abs = f;
		else if (self.changedCwd) abs = path$3.resolve(self.cwd, f);
		else abs = path$3.resolve(f);
		if (process.platform === "win32") abs = abs.replace(/\\/g, "/");
		return abs;
	}
	function isIgnored(self, path) {
		if (!self.ignore.length) return false;
		return self.ignore.some(function(item) {
			return item.matcher.match(path) || !!(item.gmatcher && item.gmatcher.match(path));
		});
	}
	function childrenIgnored(self, path) {
		if (!self.ignore.length) return false;
		return self.ignore.some(function(item) {
			return !!(item.gmatcher && item.gmatcher.match(path));
		});
	}
}));
//#endregion
//#region ../node_modules/.pnpm/glob@8.1.0/node_modules/glob/sync.js
var require_sync = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = globSync;
	globSync.GlobSync = GlobSync;
	var rp = require_fs_realpath();
	var minimatch = require_minimatch();
	minimatch.Minimatch;
	require_glob().Glob;
	__require("util");
	var path$2 = __require("path");
	var assert$1 = __require("assert");
	var isAbsolute$2 = __require("path").isAbsolute;
	var common = require_common();
	var setopts = common.setopts;
	var ownProp = common.ownProp;
	var childrenIgnored = common.childrenIgnored;
	var isIgnored = common.isIgnored;
	function globSync(pattern, options) {
		if (typeof options === "function" || arguments.length === 3) throw new TypeError("callback provided to sync glob\nSee: https://github.com/isaacs/node-glob/issues/167");
		return new GlobSync(pattern, options).found;
	}
	function GlobSync(pattern, options) {
		if (!pattern) throw new Error("must provide pattern");
		if (typeof options === "function" || arguments.length === 3) throw new TypeError("callback provided to sync glob\nSee: https://github.com/isaacs/node-glob/issues/167");
		if (!(this instanceof GlobSync)) return new GlobSync(pattern, options);
		setopts(this, pattern, options);
		if (this.noprocess) return this;
		var n = this.minimatch.set.length;
		this.matches = new Array(n);
		for (var i = 0; i < n; i++) this._process(this.minimatch.set[i], i, false);
		this._finish();
	}
	GlobSync.prototype._finish = function() {
		assert$1.ok(this instanceof GlobSync);
		if (this.realpath) {
			var self = this;
			this.matches.forEach(function(matchset, index) {
				var set = self.matches[index] = Object.create(null);
				for (var p in matchset) try {
					p = self._makeAbs(p);
					var real = rp.realpathSync(p, self.realpathCache);
					set[real] = true;
				} catch (er) {
					if (er.syscall === "stat") set[self._makeAbs(p)] = true;
					else throw er;
				}
			});
		}
		common.finish(this);
	};
	GlobSync.prototype._process = function(pattern, index, inGlobStar) {
		assert$1.ok(this instanceof GlobSync);
		var n = 0;
		while (typeof pattern[n] === "string") n++;
		var prefix;
		switch (n) {
			case pattern.length:
				this._processSimple(pattern.join("/"), index);
				return;
			case 0:
				prefix = null;
				break;
			default: prefix = pattern.slice(0, n).join("/");
		}
		var remain = pattern.slice(n);
		var read;
		if (prefix === null) read = ".";
		else if (isAbsolute$2(prefix) || isAbsolute$2(pattern.map(function(p) {
			return typeof p === "string" ? p : "[*]";
		}).join("/"))) {
			if (!prefix || !isAbsolute$2(prefix)) prefix = "/" + prefix;
			read = prefix;
		} else read = prefix;
		var abs = this._makeAbs(read);
		if (childrenIgnored(this, read)) return;
		if (remain[0] === minimatch.GLOBSTAR) this._processGlobStar(prefix, read, abs, remain, index, inGlobStar);
		else this._processReaddir(prefix, read, abs, remain, index, inGlobStar);
	};
	GlobSync.prototype._processReaddir = function(prefix, read, abs, remain, index, inGlobStar) {
		var entries = this._readdir(abs, inGlobStar);
		if (!entries) return;
		var pn = remain[0];
		var negate = !!this.minimatch.negate;
		var rawGlob = pn._glob;
		var dotOk = this.dot || rawGlob.charAt(0) === ".";
		var matchedEntries = [];
		for (var i = 0; i < entries.length; i++) {
			var e = entries[i];
			if (e.charAt(0) !== "." || dotOk) {
				var m;
				if (negate && !prefix) m = !e.match(pn);
				else m = e.match(pn);
				if (m) matchedEntries.push(e);
			}
		}
		var len = matchedEntries.length;
		if (len === 0) return;
		if (remain.length === 1 && !this.mark && !this.stat) {
			if (!this.matches[index]) this.matches[index] = Object.create(null);
			for (var i = 0; i < len; i++) {
				var e = matchedEntries[i];
				if (prefix) {
					if (prefix.slice(-1) !== "/") e = prefix + "/" + e;
					else e = prefix + e;
				}
				if (e.charAt(0) === "/" && !this.nomount) e = path$2.join(this.root, e);
				this._emitMatch(index, e);
			}
			return;
		}
		remain.shift();
		for (var i = 0; i < len; i++) {
			var e = matchedEntries[i];
			var newPattern;
			if (prefix) newPattern = [prefix, e];
			else newPattern = [e];
			this._process(newPattern.concat(remain), index, inGlobStar);
		}
	};
	GlobSync.prototype._emitMatch = function(index, e) {
		if (isIgnored(this, e)) return;
		var abs = this._makeAbs(e);
		if (this.mark) e = this._mark(e);
		if (this.absolute) e = abs;
		if (this.matches[index][e]) return;
		if (this.nodir) {
			var c = this.cache[abs];
			if (c === "DIR" || Array.isArray(c)) return;
		}
		this.matches[index][e] = true;
		if (this.stat) this._stat(e);
	};
	GlobSync.prototype._readdirInGlobStar = function(abs) {
		if (this.follow) return this._readdir(abs, false);
		var entries;
		var lstat;
		try {
			lstat = this.fs.lstatSync(abs);
		} catch (er) {
			if (er.code === "ENOENT") return null;
		}
		var isSym = lstat && lstat.isSymbolicLink();
		this.symlinks[abs] = isSym;
		if (!isSym && lstat && !lstat.isDirectory()) this.cache[abs] = "FILE";
		else entries = this._readdir(abs, false);
		return entries;
	};
	GlobSync.prototype._readdir = function(abs, inGlobStar) {
		if (inGlobStar && !ownProp(this.symlinks, abs)) return this._readdirInGlobStar(abs);
		if (ownProp(this.cache, abs)) {
			var c = this.cache[abs];
			if (!c || c === "FILE") return null;
			if (Array.isArray(c)) return c;
		}
		try {
			return this._readdirEntries(abs, this.fs.readdirSync(abs));
		} catch (er) {
			this._readdirError(abs, er);
			return null;
		}
	};
	GlobSync.prototype._readdirEntries = function(abs, entries) {
		if (!this.mark && !this.stat) for (var i = 0; i < entries.length; i++) {
			var e = entries[i];
			if (abs === "/") e = abs + e;
			else e = abs + "/" + e;
			this.cache[e] = true;
		}
		this.cache[abs] = entries;
		return entries;
	};
	GlobSync.prototype._readdirError = function(f, er) {
		switch (er.code) {
			case "ENOTSUP":
			case "ENOTDIR":
				var abs = this._makeAbs(f);
				this.cache[abs] = "FILE";
				if (abs === this.cwdAbs) {
					var error = /* @__PURE__ */ new Error(er.code + " invalid cwd " + this.cwd);
					error.path = this.cwd;
					error.code = er.code;
					throw error;
				}
				break;
			case "ENOENT":
			case "ELOOP":
			case "ENAMETOOLONG":
			case "UNKNOWN":
				this.cache[this._makeAbs(f)] = false;
				break;
			default:
				this.cache[this._makeAbs(f)] = false;
				if (this.strict) throw er;
				if (!this.silent) console.error("glob error", er);
		}
	};
	GlobSync.prototype._processGlobStar = function(prefix, read, abs, remain, index, inGlobStar) {
		var entries = this._readdir(abs, inGlobStar);
		if (!entries) return;
		var remainWithoutGlobStar = remain.slice(1);
		var gspref = prefix ? [prefix] : [];
		var noGlobStar = gspref.concat(remainWithoutGlobStar);
		this._process(noGlobStar, index, false);
		var len = entries.length;
		if (this.symlinks[abs] && inGlobStar) return;
		for (var i = 0; i < len; i++) {
			if (entries[i].charAt(0) === "." && !this.dot) continue;
			var instead = gspref.concat(entries[i], remainWithoutGlobStar);
			this._process(instead, index, true);
			var below = gspref.concat(entries[i], remain);
			this._process(below, index, true);
		}
	};
	GlobSync.prototype._processSimple = function(prefix, index) {
		var exists = this._stat(prefix);
		if (!this.matches[index]) this.matches[index] = Object.create(null);
		if (!exists) return;
		if (prefix && isAbsolute$2(prefix) && !this.nomount) {
			var trail = /[\/\\]$/.test(prefix);
			if (prefix.charAt(0) === "/") prefix = path$2.join(this.root, prefix);
			else {
				prefix = path$2.resolve(this.root, prefix);
				if (trail) prefix += "/";
			}
		}
		if (process.platform === "win32") prefix = prefix.replace(/\\/g, "/");
		this._emitMatch(index, prefix);
	};
	GlobSync.prototype._stat = function(f) {
		var abs = this._makeAbs(f);
		var needDir = f.slice(-1) === "/";
		if (f.length > this.maxLength) return false;
		if (!this.stat && ownProp(this.cache, abs)) {
			var c = this.cache[abs];
			if (Array.isArray(c)) c = "DIR";
			if (!needDir || c === "DIR") return c;
			if (needDir && c === "FILE") return false;
		}
		var stat = this.statCache[abs];
		if (!stat) {
			var lstat;
			try {
				lstat = this.fs.lstatSync(abs);
			} catch (er) {
				if (er && (er.code === "ENOENT" || er.code === "ENOTDIR")) {
					this.statCache[abs] = false;
					return false;
				}
			}
			if (lstat && lstat.isSymbolicLink()) try {
				stat = this.fs.statSync(abs);
			} catch (er) {
				stat = lstat;
			}
			else stat = lstat;
		}
		this.statCache[abs] = stat;
		var c = true;
		if (stat) c = stat.isDirectory() ? "DIR" : "FILE";
		this.cache[abs] = this.cache[abs] || c;
		if (needDir && c === "FILE") return false;
		return c;
	};
	GlobSync.prototype._mark = function(p) {
		return common.mark(this, p);
	};
	GlobSync.prototype._makeAbs = function(f) {
		return common.makeAbs(this, f);
	};
}));
//#endregion
//#region ../node_modules/.pnpm/wrappy@1.0.2/node_modules/wrappy/wrappy.js
var require_wrappy = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = wrappy;
	function wrappy(fn, cb) {
		if (fn && cb) return wrappy(fn)(cb);
		if (typeof fn !== "function") throw new TypeError("need wrapper function");
		Object.keys(fn).forEach(function(k) {
			wrapper[k] = fn[k];
		});
		return wrapper;
		function wrapper() {
			var args = new Array(arguments.length);
			for (var i = 0; i < args.length; i++) args[i] = arguments[i];
			var ret = fn.apply(this, args);
			var cb = args[args.length - 1];
			if (typeof ret === "function" && ret !== cb) Object.keys(cb).forEach(function(k) {
				ret[k] = cb[k];
			});
			return ret;
		}
	}
}));
//#endregion
//#region ../node_modules/.pnpm/once@1.4.0/node_modules/once/once.js
var require_once = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var wrappy = require_wrappy();
	module.exports = wrappy(once);
	module.exports.strict = wrappy(onceStrict);
	once.proto = once(function() {
		Object.defineProperty(Function.prototype, "once", {
			value: function() {
				return once(this);
			},
			configurable: true
		});
		Object.defineProperty(Function.prototype, "onceStrict", {
			value: function() {
				return onceStrict(this);
			},
			configurable: true
		});
	});
	function once(fn) {
		var f = function() {
			if (f.called) return f.value;
			f.called = true;
			return f.value = fn.apply(this, arguments);
		};
		f.called = false;
		return f;
	}
	function onceStrict(fn) {
		var f = function() {
			if (f.called) throw new Error(f.onceError);
			f.called = true;
			return f.value = fn.apply(this, arguments);
		};
		f.onceError = (fn.name || "Function wrapped with `once`") + " shouldn't be called more than once";
		f.called = false;
		return f;
	}
}));
//#endregion
//#region ../node_modules/.pnpm/inflight@1.0.6/node_modules/inflight/inflight.js
var require_inflight = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var wrappy = require_wrappy();
	var reqs = Object.create(null);
	var once = require_once();
	module.exports = wrappy(inflight);
	function inflight(key, cb) {
		if (reqs[key]) {
			reqs[key].push(cb);
			return null;
		} else {
			reqs[key] = [cb];
			return makeres(key);
		}
	}
	function makeres(key) {
		return once(function RES() {
			var cbs = reqs[key];
			var len = cbs.length;
			var args = slice(arguments);
			try {
				for (var i = 0; i < len; i++) cbs[i].apply(null, args);
			} finally {
				if (cbs.length > len) {
					cbs.splice(0, len);
					process.nextTick(function() {
						RES.apply(null, args);
					});
				} else delete reqs[key];
			}
		});
	}
	function slice(args) {
		var length = args.length;
		var array = [];
		for (var i = 0; i < length; i++) array[i] = args[i];
		return array;
	}
}));
//#endregion
//#region ../node_modules/.pnpm/glob@8.1.0/node_modules/glob/glob.js
var require_glob = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = glob;
	var rp = require_fs_realpath();
	var minimatch = require_minimatch();
	minimatch.Minimatch;
	var inherits = require_inherits();
	var EE = __require("events").EventEmitter;
	var path$1 = __require("path");
	var assert = __require("assert");
	var isAbsolute$1 = __require("path").isAbsolute;
	var globSync = require_sync();
	var common = require_common();
	var setopts = common.setopts;
	var ownProp = common.ownProp;
	var inflight = require_inflight();
	__require("util");
	var childrenIgnored = common.childrenIgnored;
	var isIgnored = common.isIgnored;
	var once = require_once();
	function glob(pattern, options, cb) {
		if (typeof options === "function") cb = options, options = {};
		if (!options) options = {};
		if (options.sync) {
			if (cb) throw new TypeError("callback provided to sync glob");
			return globSync(pattern, options);
		}
		return new Glob(pattern, options, cb);
	}
	glob.sync = globSync;
	var GlobSync = glob.GlobSync = globSync.GlobSync;
	glob.glob = glob;
	function extend(origin, add) {
		if (add === null || typeof add !== "object") return origin;
		var keys = Object.keys(add);
		var i = keys.length;
		while (i--) origin[keys[i]] = add[keys[i]];
		return origin;
	}
	glob.hasMagic = function(pattern, options_) {
		var options = extend({}, options_);
		options.noprocess = true;
		var set = new Glob(pattern, options).minimatch.set;
		if (!pattern) return false;
		if (set.length > 1) return true;
		for (var j = 0; j < set[0].length; j++) if (typeof set[0][j] !== "string") return true;
		return false;
	};
	glob.Glob = Glob;
	inherits(Glob, EE);
	function Glob(pattern, options, cb) {
		if (typeof options === "function") {
			cb = options;
			options = null;
		}
		if (options && options.sync) {
			if (cb) throw new TypeError("callback provided to sync glob");
			return new GlobSync(pattern, options);
		}
		if (!(this instanceof Glob)) return new Glob(pattern, options, cb);
		setopts(this, pattern, options);
		this._didRealPath = false;
		var n = this.minimatch.set.length;
		this.matches = new Array(n);
		if (typeof cb === "function") {
			cb = once(cb);
			this.on("error", cb);
			this.on("end", function(matches) {
				cb(null, matches);
			});
		}
		var self = this;
		this._processing = 0;
		this._emitQueue = [];
		this._processQueue = [];
		this.paused = false;
		if (this.noprocess) return this;
		if (n === 0) return done();
		var sync = true;
		for (var i = 0; i < n; i++) this._process(this.minimatch.set[i], i, false, done);
		sync = false;
		function done() {
			--self._processing;
			if (self._processing <= 0) {
				if (sync) process.nextTick(function() {
					self._finish();
				});
				else self._finish();
			}
		}
	}
	Glob.prototype._finish = function() {
		assert(this instanceof Glob);
		if (this.aborted) return;
		if (this.realpath && !this._didRealpath) return this._realpath();
		common.finish(this);
		this.emit("end", this.found);
	};
	Glob.prototype._realpath = function() {
		if (this._didRealpath) return;
		this._didRealpath = true;
		var n = this.matches.length;
		if (n === 0) return this._finish();
		var self = this;
		for (var i = 0; i < this.matches.length; i++) this._realpathSet(i, next);
		function next() {
			if (--n === 0) self._finish();
		}
	};
	Glob.prototype._realpathSet = function(index, cb) {
		var matchset = this.matches[index];
		if (!matchset) return cb();
		var found = Object.keys(matchset);
		var self = this;
		var n = found.length;
		if (n === 0) return cb();
		var set = this.matches[index] = Object.create(null);
		found.forEach(function(p, i) {
			p = self._makeAbs(p);
			rp.realpath(p, self.realpathCache, function(er, real) {
				if (!er) set[real] = true;
				else if (er.syscall === "stat") set[p] = true;
				else self.emit("error", er);
				if (--n === 0) {
					self.matches[index] = set;
					cb();
				}
			});
		});
	};
	Glob.prototype._mark = function(p) {
		return common.mark(this, p);
	};
	Glob.prototype._makeAbs = function(f) {
		return common.makeAbs(this, f);
	};
	Glob.prototype.abort = function() {
		this.aborted = true;
		this.emit("abort");
	};
	Glob.prototype.pause = function() {
		if (!this.paused) {
			this.paused = true;
			this.emit("pause");
		}
	};
	Glob.prototype.resume = function() {
		if (this.paused) {
			this.emit("resume");
			this.paused = false;
			if (this._emitQueue.length) {
				var eq = this._emitQueue.slice(0);
				this._emitQueue.length = 0;
				for (var i = 0; i < eq.length; i++) {
					var e = eq[i];
					this._emitMatch(e[0], e[1]);
				}
			}
			if (this._processQueue.length) {
				var pq = this._processQueue.slice(0);
				this._processQueue.length = 0;
				for (var i = 0; i < pq.length; i++) {
					var p = pq[i];
					this._processing--;
					this._process(p[0], p[1], p[2], p[3]);
				}
			}
		}
	};
	Glob.prototype._process = function(pattern, index, inGlobStar, cb) {
		assert(this instanceof Glob);
		assert(typeof cb === "function");
		if (this.aborted) return;
		this._processing++;
		if (this.paused) {
			this._processQueue.push([
				pattern,
				index,
				inGlobStar,
				cb
			]);
			return;
		}
		var n = 0;
		while (typeof pattern[n] === "string") n++;
		var prefix;
		switch (n) {
			case pattern.length:
				this._processSimple(pattern.join("/"), index, cb);
				return;
			case 0:
				prefix = null;
				break;
			default: prefix = pattern.slice(0, n).join("/");
		}
		var remain = pattern.slice(n);
		var read;
		if (prefix === null) read = ".";
		else if (isAbsolute$1(prefix) || isAbsolute$1(pattern.map(function(p) {
			return typeof p === "string" ? p : "[*]";
		}).join("/"))) {
			if (!prefix || !isAbsolute$1(prefix)) prefix = "/" + prefix;
			read = prefix;
		} else read = prefix;
		var abs = this._makeAbs(read);
		if (childrenIgnored(this, read)) return cb();
		if (remain[0] === minimatch.GLOBSTAR) this._processGlobStar(prefix, read, abs, remain, index, inGlobStar, cb);
		else this._processReaddir(prefix, read, abs, remain, index, inGlobStar, cb);
	};
	Glob.prototype._processReaddir = function(prefix, read, abs, remain, index, inGlobStar, cb) {
		var self = this;
		this._readdir(abs, inGlobStar, function(er, entries) {
			return self._processReaddir2(prefix, read, abs, remain, index, inGlobStar, entries, cb);
		});
	};
	Glob.prototype._processReaddir2 = function(prefix, read, abs, remain, index, inGlobStar, entries, cb) {
		if (!entries) return cb();
		var pn = remain[0];
		var negate = !!this.minimatch.negate;
		var rawGlob = pn._glob;
		var dotOk = this.dot || rawGlob.charAt(0) === ".";
		var matchedEntries = [];
		for (var i = 0; i < entries.length; i++) {
			var e = entries[i];
			if (e.charAt(0) !== "." || dotOk) {
				var m;
				if (negate && !prefix) m = !e.match(pn);
				else m = e.match(pn);
				if (m) matchedEntries.push(e);
			}
		}
		var len = matchedEntries.length;
		if (len === 0) return cb();
		if (remain.length === 1 && !this.mark && !this.stat) {
			if (!this.matches[index]) this.matches[index] = Object.create(null);
			for (var i = 0; i < len; i++) {
				var e = matchedEntries[i];
				if (prefix) {
					if (prefix !== "/") e = prefix + "/" + e;
					else e = prefix + e;
				}
				if (e.charAt(0) === "/" && !this.nomount) e = path$1.join(this.root, e);
				this._emitMatch(index, e);
			}
			return cb();
		}
		remain.shift();
		for (var i = 0; i < len; i++) {
			var e = matchedEntries[i];
			if (prefix) {
				if (prefix !== "/") e = prefix + "/" + e;
				else e = prefix + e;
			}
			this._process([e].concat(remain), index, inGlobStar, cb);
		}
		cb();
	};
	Glob.prototype._emitMatch = function(index, e) {
		if (this.aborted) return;
		if (isIgnored(this, e)) return;
		if (this.paused) {
			this._emitQueue.push([index, e]);
			return;
		}
		var abs = isAbsolute$1(e) ? e : this._makeAbs(e);
		if (this.mark) e = this._mark(e);
		if (this.absolute) e = abs;
		if (this.matches[index][e]) return;
		if (this.nodir) {
			var c = this.cache[abs];
			if (c === "DIR" || Array.isArray(c)) return;
		}
		this.matches[index][e] = true;
		var st = this.statCache[abs];
		if (st) this.emit("stat", e, st);
		this.emit("match", e);
	};
	Glob.prototype._readdirInGlobStar = function(abs, cb) {
		if (this.aborted) return;
		if (this.follow) return this._readdir(abs, false, cb);
		var lstatkey = "lstat\0" + abs;
		var self = this;
		var lstatcb = inflight(lstatkey, lstatcb_);
		if (lstatcb) self.fs.lstat(abs, lstatcb);
		function lstatcb_(er, lstat) {
			if (er && er.code === "ENOENT") return cb();
			var isSym = lstat && lstat.isSymbolicLink();
			self.symlinks[abs] = isSym;
			if (!isSym && lstat && !lstat.isDirectory()) {
				self.cache[abs] = "FILE";
				cb();
			} else self._readdir(abs, false, cb);
		}
	};
	Glob.prototype._readdir = function(abs, inGlobStar, cb) {
		if (this.aborted) return;
		cb = inflight("readdir\0" + abs + "\0" + inGlobStar, cb);
		if (!cb) return;
		if (inGlobStar && !ownProp(this.symlinks, abs)) return this._readdirInGlobStar(abs, cb);
		if (ownProp(this.cache, abs)) {
			var c = this.cache[abs];
			if (!c || c === "FILE") return cb();
			if (Array.isArray(c)) return cb(null, c);
		}
		this.fs.readdir(abs, readdirCb(this, abs, cb));
	};
	function readdirCb(self, abs, cb) {
		return function(er, entries) {
			if (er) self._readdirError(abs, er, cb);
			else self._readdirEntries(abs, entries, cb);
		};
	}
	Glob.prototype._readdirEntries = function(abs, entries, cb) {
		if (this.aborted) return;
		if (!this.mark && !this.stat) for (var i = 0; i < entries.length; i++) {
			var e = entries[i];
			if (abs === "/") e = abs + e;
			else e = abs + "/" + e;
			this.cache[e] = true;
		}
		this.cache[abs] = entries;
		return cb(null, entries);
	};
	Glob.prototype._readdirError = function(f, er, cb) {
		if (this.aborted) return;
		switch (er.code) {
			case "ENOTSUP":
			case "ENOTDIR":
				var abs = this._makeAbs(f);
				this.cache[abs] = "FILE";
				if (abs === this.cwdAbs) {
					var error = /* @__PURE__ */ new Error(er.code + " invalid cwd " + this.cwd);
					error.path = this.cwd;
					error.code = er.code;
					this.emit("error", error);
					this.abort();
				}
				break;
			case "ENOENT":
			case "ELOOP":
			case "ENAMETOOLONG":
			case "UNKNOWN":
				this.cache[this._makeAbs(f)] = false;
				break;
			default:
				this.cache[this._makeAbs(f)] = false;
				if (this.strict) {
					this.emit("error", er);
					this.abort();
				}
				if (!this.silent) console.error("glob error", er);
		}
		return cb();
	};
	Glob.prototype._processGlobStar = function(prefix, read, abs, remain, index, inGlobStar, cb) {
		var self = this;
		this._readdir(abs, inGlobStar, function(er, entries) {
			self._processGlobStar2(prefix, read, abs, remain, index, inGlobStar, entries, cb);
		});
	};
	Glob.prototype._processGlobStar2 = function(prefix, read, abs, remain, index, inGlobStar, entries, cb) {
		if (!entries) return cb();
		var remainWithoutGlobStar = remain.slice(1);
		var gspref = prefix ? [prefix] : [];
		var noGlobStar = gspref.concat(remainWithoutGlobStar);
		this._process(noGlobStar, index, false, cb);
		var isSym = this.symlinks[abs];
		var len = entries.length;
		if (isSym && inGlobStar) return cb();
		for (var i = 0; i < len; i++) {
			if (entries[i].charAt(0) === "." && !this.dot) continue;
			var instead = gspref.concat(entries[i], remainWithoutGlobStar);
			this._process(instead, index, true, cb);
			var below = gspref.concat(entries[i], remain);
			this._process(below, index, true, cb);
		}
		cb();
	};
	Glob.prototype._processSimple = function(prefix, index, cb) {
		var self = this;
		this._stat(prefix, function(er, exists) {
			self._processSimple2(prefix, index, er, exists, cb);
		});
	};
	Glob.prototype._processSimple2 = function(prefix, index, er, exists, cb) {
		if (!this.matches[index]) this.matches[index] = Object.create(null);
		if (!exists) return cb();
		if (prefix && isAbsolute$1(prefix) && !this.nomount) {
			var trail = /[\/\\]$/.test(prefix);
			if (prefix.charAt(0) === "/") prefix = path$1.join(this.root, prefix);
			else {
				prefix = path$1.resolve(this.root, prefix);
				if (trail) prefix += "/";
			}
		}
		if (process.platform === "win32") prefix = prefix.replace(/\\/g, "/");
		this._emitMatch(index, prefix);
		cb();
	};
	Glob.prototype._stat = function(f, cb) {
		var abs = this._makeAbs(f);
		var needDir = f.slice(-1) === "/";
		if (f.length > this.maxLength) return cb();
		if (!this.stat && ownProp(this.cache, abs)) {
			var c = this.cache[abs];
			if (Array.isArray(c)) c = "DIR";
			if (!needDir || c === "DIR") return cb(null, c);
			if (needDir && c === "FILE") return cb();
		}
		var stat = this.statCache[abs];
		if (stat !== void 0) {
			if (stat === false) return cb(null, stat);
			else {
				var type = stat.isDirectory() ? "DIR" : "FILE";
				if (needDir && type === "FILE") return cb();
				else return cb(null, type, stat);
			}
		}
		var self = this;
		var statcb = inflight("stat\0" + abs, lstatcb_);
		if (statcb) self.fs.lstat(abs, statcb);
		function lstatcb_(er, lstat) {
			if (lstat && lstat.isSymbolicLink()) return self.fs.stat(abs, function(er, stat) {
				if (er) self._stat2(f, abs, null, lstat, cb);
				else self._stat2(f, abs, er, stat, cb);
			});
			else self._stat2(f, abs, er, lstat, cb);
		}
	};
	Glob.prototype._stat2 = function(f, abs, er, stat, cb) {
		if (er && (er.code === "ENOENT" || er.code === "ENOTDIR")) {
			this.statCache[abs] = false;
			return cb();
		}
		var needDir = f.slice(-1) === "/";
		this.statCache[abs] = stat;
		if (abs.slice(-1) === "/" && stat && !stat.isDirectory()) return cb(null, false, stat);
		var c = true;
		if (stat) c = stat.isDirectory() ? "DIR" : "FILE";
		this.cache[abs] = this.cache[abs] || c;
		if (needDir && c === "FILE") return cb();
		return cb(null, c, stat);
	};
}));
//#endregion
//#region src/dialects/cockroach/grammar.ts
var import_glob = /* @__PURE__ */ __toESM(require_glob(), 1);
const splitSqlType = (sqlType) => {
	const toMatch = sqlType.replaceAll("[]", "");
	const match = toMatch.match(/^(\w+(?:\s+\w+)*)\(([^)]*)\)?$/i);
	return {
		type: match ? match[1] : toMatch,
		options: match ? match[2].replaceAll(", ", ",") : null
	};
};
const indexName = (tableName, columns) => {
	return `${tableName}_${columns.join("_")}_index`;
};
function stringFromIdentityProperty(field) {
	return typeof field === "string" ? field : typeof field === "undefined" ? void 0 : String(field);
}
function maxRangeForIdentityBasedOn(columnType) {
	return columnType === "int4" ? "2147483647" : columnType === "int8" ? "9223372036854775807" : "32767";
}
function minRangeForIdentityBasedOn(columnType) {
	return columnType === "int4" ? "-2147483648" : columnType === "int8" ? "-9223372036854775808" : "-32768";
}
function stringFromDatabaseIdentityProperty(field) {
	return typeof field === "string" ? field : typeof field === "undefined" || field === null ? null : typeof field === "bigint" ? field.toString() : String(field);
}
const parseOnType = (type) => {
	switch (type) {
		case "a": return "NO ACTION";
		case "r": return "RESTRICT";
		case "n": return "SET NULL";
		case "c": return "CASCADE";
		case "d": return "SET DEFAULT";
		default: throw new Error(`Unknown foreign key type: ${type}`);
	}
};
const systemNamespaceNames = [
	"crdb_internal",
	"information_schema",
	"pg_catalog",
	"pg_extension"
];
const isSystemNamespace = (name) => {
	return systemNamespaceNames.indexOf(name) >= 0;
};
const parseViewDefinition = (value) => {
	if (!value) return null;
	return value.replace(/\s+/g, " ").replace(";", "").trim();
};
const defaultNameForPK = (table) => {
	return `${table}_pkey`;
};
const defaultNameForFK = (table, columns, tableTo, columnsTo) => {
	const desired = `${table}_${columns.join("_")}_${tableTo}_${columnsTo.join("_")}_fkey`;
	return desired.length > 63 ? table.length < 45 ? `${table}_${hash(desired)}_fkey` : `${hash(desired)}_fkey` : desired;
};
const defaultNameForUnique = (table, ...columns) => {
	return `${table}_${columns.join("_")}_key`;
};
function trimDefaultValueSuffix(defaultValue) {
	let res = defaultValue.endsWith("[]") ? defaultValue.slice(0, -2) : defaultValue;
	res = res.replace(/(::["a-zA-Z_][\w\s.\-"]*?(?:\([^()]*\))?(?:\[\])?)+$/g, "");
	return res;
}
const defaultForColumn = (type, def, dimensions, isEnum) => {
	if (def === null || def === void 0) return null;
	let value = trimDefaultValueSuffix(String(def));
	const grammarType = typeFor(type, isEnum);
	if (grammarType) {
		if (dimensions > 0) return grammarType.defaultArrayFromIntrospect(value);
		return grammarType.defaultFromIntrospect(String(value));
	}
	throw Error();
};
const defaultToSQL = (it) => {
	if (!it.default) return "";
	const { type: columnType, dimensions, typeSchema } = it;
	const value = it.default;
	if (typeSchema) return `${value}::${typeSchema && typeSchema !== "public" ? `"${typeSchema}".` : ""}"${columnType}"${dimensions > 0 ? "[]" : ""}`;
	const suffix = dimensions > 0 ? `::${columnType}[]` : "";
	if (typeFor(columnType, Boolean(typeSchema))) return `${it.default ?? ""}${suffix}`;
	throw Error();
};
const dateTimeRegex = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?|\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?)$/;
const dateRegex = /^(\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?)?|\d{4}-\d{2}-\d{2})$/;
function formatTimestamp(date, modify, precision) {
	if (!dateTimeRegex.test(date)) return date;
	const instant = hasTimeZoneSuffix(date) ? qi.Instant.from(date) : qi.Instant.from(date + "Z");
	const iso = instant.toString();
	const fractionalDigits = iso.replace("Z", "").split(".")[1]?.length ?? 0;
	if (!precision && fractionalDigits > 6) precision = 6;
	if (!precision) return iso;
	const formattedPrecision = fractionalDigits > precision ? instant.toString({ fractionalSecondDigits: precision }) : iso;
	return modify ? formattedPrecision : iso;
}
function formatTime(date, modify, precision = 0) {
	const match = date.match(timeTzRegex);
	if (!match) return date;
	const time = match[0];
	const timestampInstant = hasTimeZoneSuffix(time) ? qi.Instant.from(`1970-01-01T${time}`) : qi.Instant.from(`1970-01-01T${time}Z`);
	const iso = timestampInstant.toString();
	const fractionalDigits = iso.replace("Z", "").split(".")[1]?.length ?? 0;
	if (!precision && fractionalDigits > 6) precision = 6;
	if (!precision) return iso;
	const formattedPrecision = fractionalDigits > precision ? timestampInstant.toString({ fractionalSecondDigits: precision }) : iso;
	return modify ? formattedPrecision : iso;
}
function formatDate(date) {
	if (!dateRegex.test(date)) return date;
	const match = date.match(dateExtractRegex);
	if (!match) return date;
	return match[0];
}
function formatDecimal(type, value) {
	const { options } = splitSqlType(type);
	const [integerPart, dp] = value.split(".");
	const decimalPart = dp ?? "";
	let scale;
	if (options) {
		const [_, s] = options.split(",");
		scale = s !== void 0 ? Number(s) : 0;
	}
	if (typeof scale === "undefined") return value;
	if (scale === 0) return integerPart;
	if (scale === decimalPart.length) return value;
	return `${integerPart}.${scale > decimalPart.length ? decimalPart.padEnd(scale, "0") : decimalPart.slice(0, scale)}`;
}
function formatBit(type, value, trimToOneLength = false) {
	if (!value) return value;
	const { options } = splitSqlType(type);
	const length = !options ? trimToOneLength ? 1 : Number(options) : Number(options);
	if (value.length > length) return value.substring(0, length);
	return value.padEnd(length, "0");
}
function formatString(type, value, mode = "default") {
	if (!value) return value;
	const { options } = splitSqlType(type);
	if (!options && mode === "default") return value;
	const length = !options ? 1 : Number(options);
	if (value.length <= length) return value;
	value = value.substring(0, length);
	return value;
}
const escapeForSqlDefault = (input, mode = "default") => {
	let value = input.replace(/\\/g, "\\\\");
	if (mode === "arr") value = value.replace(/'/g, "''").replaceAll("\"", "\\\"");
	else if (mode === "enum-arr") value = value.replace(/'/g, "''").replaceAll("\"", "\\\"").replace(",", "\\,");
	else value = value.replace(/'/g, "\\'");
	return value;
};
const unescapeFromSqlDefault = (input) => {
	input = /^e'.*'$/s.test(input) ? input.replace(/e'/g, "'") : input;
	input = trimChar(input, "'");
	return input.replace(/\\"/g, "\"").replace(/\\'/g, "'").replace(/\\\\/g, "\\");
};
const escapeForTsLiteral = (input) => {
	return input.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
};
const isDefaultAction = (action) => {
	return action.toLowerCase() === "no action";
};
const defaults = {
	identity: {
		startWith: "1",
		increment: "1",
		min: "1",
		maxFor: (type) => {
			if (type === "int2") return "32767";
			if (type === "int4") return "2147483647";
			if (type === "int8") return "9223372036854775807";
			throw new Error(`Unknow identity column type: ${type}`);
		},
		cache: 1
	},
	index: { method: "btree" }
};
const defaultsCommutative = (diffDef, type, dimensions, isEnum) => {
	if (!diffDef) return false;
	if (diffDef.from === diffDef.to) return true;
	let from = diffDef.from;
	let to = diffDef.to;
	if (from === to) return true;
	for (const it of [[
		"current_timestamp",
		"now",
		"now()",
		"current_timestamp()"
	]]) {
		const leftIn = it.some((x) => x === from);
		const rightIn = it.some((x) => x === to);
		if (leftIn && rightIn) return true;
	}
	if (dimensions > 0 && from && to) {
		from = trimChar(from, "'");
		to = trimChar(to, "'");
	}
	if (isEnum && dimensions > 0 && from && to) {
		try {
			to = stringifyArray(parseArray(to), "ts", (v) => `"${v}"`);
			from = stringifyArray(parseArray(from), "ts", (v) => {
				v = unescapeFromSqlDefault(v);
				return `"${v}"`;
			});
			if (to === from) return true;
		} catch {}
		return false;
	}
	if ((type.startsWith("bit") || type.startsWith("varbit")) && from && to) {
		if (formatBit(type, diffDef.from, true) === formatBit(type, diffDef?.to, true)) return true;
		try {
			const stringify = (v) => {
				return `${formatBit(type, v, true)}`;
			};
			const toArray = stringifyArray(parseArray(to), "sql", stringify);
			if (from === toArray) return true;
		} catch {}
		return false;
	}
	if (type.startsWith("decimal") && dimensions > 0 && from && to) {
		try {
			const stringify = (v) => {
				return `${formatDecimal(type, v)}`;
			};
			const toArray = stringifyArray(parseArray(to), "sql", stringify);
			if (from === toArray) return true;
		} catch {}
		return false;
	}
	if (type.startsWith("timestamp")) {
		from = from?.replace("Z", "+00") ?? null;
		to = to?.replace("Z", "+00") ?? null;
		if (from === to) return true;
		const { options } = splitSqlType(type);
		const precision = options ? Number(options) : void 0;
		if (from && to) {
			from = trimChar(from, "'");
			to = trimChar(to, "'");
			if (dimensions > 0) {
				try {
					const stringify = (v, modify) => {
						v = trimChar(v, "\"");
						if (!type.includes("tz")) v = v.replace(timezoneSuffixRegexp, "");
						const formatted = formatTimestamp(v, modify, precision);
						return `"${type.includes("tz") ? formatted : formatted.replace(timezoneSuffixRegexp, "")}"`;
					};
					const toArray = stringifyArray(parseArray(to), "sql", (v) => stringify(v, true));
					if (stringifyArray(parseArray(from), "sql", (v) => stringify(v, false)) === toArray) return true;
				} catch {}
				return false;
			}
			const trimTz = (value, type) => {
				return type.includes("tz") ? value : value.replace(timezoneSuffixRegexp, "");
			};
			from = trimTz(from, type);
			to = trimTz(to, type);
			const formattedTo = trimTz(formatTimestamp(to, true, precision), type);
			if (trimTz(formatTimestamp(from, false, precision), type) === formattedTo) return true;
		}
		return false;
	}
	if (type.startsWith("time")) {
		from = from?.replace("Z", "+00") ?? null;
		to = to?.replace("Z", "+00") ?? null;
		if (from === to) return true;
		const { options } = splitSqlType(type);
		const precision = options ? Number(options) : void 0;
		if (from && to) {
			from = trimChar(from, "'");
			to = trimChar(to, "'");
			if (dimensions > 0) {
				try {
					const stringify = (v, modify) => {
						if (!type.includes("tz")) v = v.replace(timezoneSuffixRegexp, "");
						const formatted = formatTime(v, modify, precision);
						return `"${type.includes("tz") ? formatted : formatted.replace(timezoneSuffixRegexp, "")}"`;
					};
					const toArray = stringifyArray(parseArray(to), "sql", (v) => stringify(v, true));
					if (stringifyArray(parseArray(from), "sql", (v) => stringify(v, false)) === toArray) return true;
				} catch {}
				return false;
			}
			const trimTz = (value, type) => {
				return type.includes("tz") ? value : value.replace(timezoneSuffixRegexp, "");
			};
			from = trimTz(from, type);
			to = trimTz(to, type);
			const formattedTo = trimTz(formatTime(to, true, precision), type);
			if (trimTz(formatTime(from, false, precision), type) === formattedTo) return true;
		}
		return false;
	}
	if (type.startsWith("date")) {
		if (from && to) {
			from = trimChar(from, "'");
			to = trimChar(to, "'");
			if (dimensions > 0) {
				try {
					const toArray = stringifyArray(parseArray(to), "sql", (v) => formatDate(v));
					if (from === toArray) return true;
				} catch {}
				return false;
			}
			if (from === formatDate(to)) return true;
		}
		return false;
	}
	if (type.startsWith("char") || type.startsWith("varchar") || type.startsWith("text") || type.startsWith("string")) {
		if (from && to) {
			if (dimensions > 0) {
				try {
					const toArray = stringifyArray(parseArray(to), "sql", (v) => formatString(type, v, "arr"));
					if (stringifyArray(parseArray(from), "sql", (v) => String(v)) === toArray) return true;
				} catch {}
				return false;
			}
		}
		return false;
	}
	if (type.startsWith("vector")) {
		if (from?.replaceAll(".0", "") === to) return true;
		if (to?.replaceAll(".0", "") === from) return true;
	}
	if (["real", "float"].find((dataType) => type.startsWith(dataType)) && (from?.replace(".0", "") === to || to === from?.replace(".0", ""))) return true;
	if (type === "jsonb" && from && to) {
		if (stringify(parse$1(trimChar(from, "'"))) === stringify(parse$1(trimChar(to, "'")))) return true;
	}
	return false;
};
const commutativeTypes = [["char(1)", "char"]];
const typesCommutative = (left, right) => {
	for (const it of commutativeTypes) {
		const leftIn = it.some((x) => x === left);
		const rightIn = it.some((x) => x === right);
		if (leftIn && rightIn) return true;
	}
};
const Int2 = {
	is: (type) => /^\s*int2(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "int2",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => ({ default: value ?? "" }),
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return { default: stringifyArray(res, "ts", (v) => {
				return `${v}`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Int4 = {
	is: (type) => /^\s*int4(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "int4",
	defaultFromDrizzle: Int2.defaultFromDrizzle,
	defaultArrayFromDrizzle: Int2.defaultArrayFromDrizzle,
	defaultFromIntrospect: Int2.defaultFromIntrospect,
	defaultArrayFromIntrospect: Int2.defaultArrayFromIntrospect,
	toTs: Int2.toTs,
	toArrayTs: Int2.toArrayTs
};
const Int8 = {
	is: (type) => /^\s*int8(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "int8",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return {
			options: { mode: "number" },
			default: ""
		};
		const { mode, value: def } = numberForTs(value);
		return {
			options: { mode },
			default: def
		};
	},
	toArrayTs: (_, value) => {
		if (!value) return {
			options: { mode: "number" },
			default: ""
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options: { mode: "bigint" },
				default: stringifyArray(res, "ts", (v) => `${v}n`)
			};
		} catch {
			return {
				options: { mode: "bigint" },
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Bool = {
	is: (type) => /^\s*bool(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "bool",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return trimChar(value, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => ({ default: value ?? "" }),
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return { default: stringifyArray(res, "ts", (v) => {
				return v === "true" ? "true" : "false";
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Uuid = {
	is: (type) => /^\s*uuid(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "uuid",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		value = trimChar(value, "'");
		if (value === "gen_random_uuid()") return {
			options,
			default: ".defaultRandom()"
		};
		if (value === "uuid_generate_v4()") return {
			options,
			default: `sql\`${value}\``
		};
		return {
			options,
			default: `"${trimChar(value, "'")}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${v}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Real = {
	is: (type) => /^\s*real(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "real",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => ({ default: value ?? "" }),
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return { default: stringifyArray(res, "ts", (v) => {
				return `${v}`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Float = {
	is: (type) => /^\s*float(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "float",
	defaultFromDrizzle: Real.defaultFromDrizzle,
	defaultArrayFromDrizzle: Real.defaultArrayFromDrizzle,
	defaultFromIntrospect: Real.defaultFromIntrospect,
	defaultArrayFromIntrospect: Real.defaultArrayFromIntrospect,
	toTs: Real.toTs,
	toArrayTs: Real.toArrayTs
};
const Decimal = {
	is: (type) => /^\s*decimal(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "decimal",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const [precision, scale] = parseParams(type);
		const options = {};
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		if (Number.isNaN(Number(value))) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		const { mode, value: def } = numberForTs(value);
		if (mode === "number") return {
			options,
			default: `"${def}"`
		};
		return {
			default: def,
			options: {
				mode,
				...options
			}
		};
	},
	toArrayTs: (type, value) => {
		const [precision, scale] = parseParams(type);
		const options = {};
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
	}
};
const Bit = {
	is: (type) => /^\s*bit(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "bit",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value.replace(/^B'/, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const [length] = parseParams(type);
		const options = length ? { length: Number(length) } : {};
		if (!value) return {
			options,
			default: ""
		};
		if (/^'[01]+'$/.test(value)) return {
			options,
			default: value
		};
		return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
	},
	toArrayTs: (type, value) => {
		const [length] = parseParams(type);
		const options = length ? { length: Number(length) } : {};
		if (!value) return {
			options,
			default: ""
		};
		let isDrizzleSql = false;
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			const def = stringifyArray(res, "ts", (v) => {
				if (!/^[01]+$/.test(v)) isDrizzleSql = true;
				return `"${v}"`;
			});
			return {
				options,
				default: isDrizzleSql ? `sql\`${escapeForSqlTemplate(value)}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const VarBit = {
	is: (type) => /^\s*varbit(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "varbit",
	defaultFromDrizzle: Bit.defaultFromDrizzle,
	defaultArrayFromDrizzle: Bit.defaultArrayFromDrizzle,
	defaultFromIntrospect: Bit.defaultFromIntrospect,
	defaultArrayFromIntrospect: Bit.defaultArrayFromIntrospect,
	toTs: Bit.toTs,
	toArrayTs: Bit.toArrayTs
};
const Timestamp = {
	is: (type) => /^\s*timestamp(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "timestamp",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `'${value.toISOString().replace("T", " ").replace("Z", "")}'`;
		return `'${String(value)}'`;
	},
	defaultArrayFromDrizzle(value) {
		return `'${stringifyArray(value, "sql", (v) => {
			if (v instanceof Date) return `"${v.toISOString().replace("T", " ").replace("Z", "")}"`;
			return `"${String(v)}"`;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = { mode: "string" };
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		if (value === "now()" || value === "current_timestamp()") return {
			default: ".defaultNow()",
			options
		};
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	},
	toArrayTs: (type, value) => {
		const options = { mode: "string" };
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => `"${v}"`)
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const TimestampTZ = {
	is: (type) => /^\s*timestamptz(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "timestamp",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `'${value.toISOString().replace("T", " ").replace("Z", "+00")}'`;
		return `'${String(value)}'`;
	},
	defaultArrayFromDrizzle(value) {
		return `'${stringifyArray(value, "sql", (v) => {
			if (v instanceof Date) return `"${v.toISOString().replace("T", " ").replace("Z", "+00")}"`;
			return `"${String(v)}"`;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {
			mode: "string",
			withTimezone: true
		};
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		if (value === "now()" || value === "current_timestamp()") return {
			default: ".defaultNow()",
			options
		};
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	},
	toArrayTs: (type, value) => {
		const options = {
			withTimezone: true,
			mode: "string"
		};
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => `"${v}"`)
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Time = {
	is: (type) => /^\s*time(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "time",
	defaultFromDrizzle: (value) => {
		return `'${String(value)}'`;
	},
	defaultArrayFromDrizzle(value) {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		if (value === "now()" || value === "current_timestamp()") return {
			default: ".defaultNow()",
			options
		};
		try {
			qi.PlainTime.from(value.substring(1, value.length - 1));
			return {
				default: value,
				options
			};
		} catch {
			return {
				default: `sql\`${escapeForSqlTemplate(value)}\``,
				options
			};
		}
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => `"${v}"`)
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const TimeTz = {
	is: (type) => /^\s*timetz(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "time",
	defaultFromDrizzle: Time.defaultFromDrizzle,
	defaultArrayFromDrizzle: Time.defaultArrayFromDrizzle,
	defaultFromIntrospect: Time.defaultFromIntrospect,
	defaultArrayFromIntrospect: Time.defaultArrayFromIntrospect,
	toTs: (type, value) => {
		const options = { withTimezone: true };
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		if (value === "now()" || value === "current_timestamp()") return {
			default: ".defaultNow()",
			options
		};
		try {
			qi.PlainTime.from(value.substring(1, value.length - 1));
			return {
				default: value,
				options
			};
		} catch {
			return {
				default: `sql\`${escapeForSqlTemplate(value)}\``,
				options
			};
		}
	},
	toArrayTs: (type, value) => {
		const options = { withTimezone: true };
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => `"${v}"`)
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const DateType = {
	is: (type) => /^\s*date(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "date",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `'${value.toISOString().split("T")[0]}'`;
		return `'${String(value)}'`;
	},
	defaultArrayFromDrizzle(value) {
		return `'${stringifyArray(value, "sql", (v) => {
			if (v instanceof Date) return v.toISOString().split("T")[0];
			return String(v);
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		const options = { mode: "string" };
		if (!value) return {
			default: "",
			options
		};
		if (value === "now()" || value === "current_timestamp()") return {
			default: ".defaultNow()",
			options
		};
		try {
			qi.PlainDate.from(value.substring(1, value.length - 1));
			return {
				default: value,
				options
			};
		} catch {
			return {
				default: `sql\`${escapeForSqlTemplate(value)}\``,
				options
			};
		}
	},
	toArrayTs: (type, value) => {
		const options = { mode: "string" };
		const [precision] = parseParams(type);
		if (precision) options.precision = Number(precision);
		if (!value) return {
			default: "",
			options
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => `"${v}"`)
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Char = {
	is: (type) => /^\s*char|character(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "char",
	defaultFromDrizzle: (value) => {
		const escaped = escapeForSqlDefault(String(value));
		return String(value).includes("\\") || String(value).includes("'") ? `e'${escaped}'` : `'${escaped}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			const escaped = escapeForSqlDefault(v, "arr");
			if (v.includes("\\") || v.includes("\"") || v.includes(",")) return `"${escaped}"`;
			return escaped;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: `"${escapeForTsLiteral(unescapeFromSqlDefault(value))}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${escapeForTsLiteral(unescapeFromSqlDefault(v))}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Varchar = {
	is: (type) => /^\s*varchar|character varying(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "varchar",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultArrayFromDrizzle: Char.defaultArrayFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	defaultArrayFromIntrospect: Char.defaultArrayFromIntrospect,
	toTs: Char.toTs,
	toArrayTs: Char.toArrayTs
};
const StringType = {
	is: (type) => /^\s*string(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "string",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultArrayFromDrizzle: Char.defaultArrayFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	defaultArrayFromIntrospect: Char.defaultArrayFromIntrospect,
	toTs: Char.toTs,
	toArrayTs: Char.toArrayTs
};
const Jsonb = {
	is: (type) => /^\s*jsonb\s*$/i.test(type),
	drizzleImport: () => "jsonb",
	defaultFromDrizzle: (value) => {
		let shouldEscape = false;
		const stringified = stringify(value, (_, value) => {
			if (typeof value !== "string") return value;
			if (value.includes("'") || value.includes("\"") || value.includes("\\")) shouldEscape = true;
			return value;
		}, void 0, void 0);
		return shouldEscape ? `e'${stringified.replaceAll("'", "\\'").replaceAll("\\\"", "\\\\\"")}'` : `'${stringified}'`;
	},
	defaultArrayFromDrizzle: () => {
		return `'[]'`;
	},
	defaultFromIntrospect: (value) => value.replaceAll(`": "`, `":"`),
	defaultArrayFromIntrospect: () => {
		return `'[]'`;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		const trimmed = trimChar(unescapeFromSqlDefault(value), "'");
		try {
			const parsed = parse$1(trimmed);
			return { default: stringify(parsed, (_, value) => {
				return value;
			}, void 0, true) };
		} catch {}
		return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
	},
	toArrayTs: () => {
		return {
			default: "",
			options: {}
		};
	}
};
const Interval = {
	is: (type) => /^interval(\s+(year|month|day|hour|minute|second)(\s+to\s+(month|day|hour|minute|second))?)?(?:\((\d+)\))?(\[\])?$/i.test(type),
	drizzleImport: () => "interval",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return `"${v}"`;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		const fields = parseIntervalFields(type);
		if (fields.fields) options["fields"] = fields.fields;
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: `"${trimChar(value, "'")}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		const fields = parseIntervalFields(type);
		if (fields.fields) options["fields"] = fields.fields;
		if (!value) return {
			options,
			default: ""
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${v}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Vector = {
	is: (type) => /^\s*vector(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "vector",
	defaultFromDrizzle: (value) => {
		return `'[${String(value).replaceAll(" ", "")}]'`;
	},
	defaultArrayFromDrizzle: () => {
		return "";
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: () => {
		return "";
	},
	toTs: (type, value) => {
		const options = {};
		const [dimensions] = parseParams(type);
		if (dimensions) options["dimensions"] = Number(dimensions);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: trimChar(value, "'")
		};
	},
	toArrayTs: () => {
		return {
			default: "",
			options: {}
		};
	}
};
const Enum = {
	is: (_type) => {
		throw Error("Mocked");
	},
	drizzleImport: () => "cockroachEnum",
	defaultFromDrizzle: (value) => {
		if (!value) return "";
		if (value.includes("'") || value.includes("\\")) return `e'${escapeForSqlDefault(value, "default")}'`;
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			const escaped = escapeForSqlDefault(v, "enum-arr");
			if (v.includes("'") || v.includes(",") || v.includes("\\") || v.includes("\"")) return `"${escaped}"`;
			return escaped;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: `"${escapeForTsLiteral(unescapeFromSqlDefault(trimChar(value, "'")))}"`
		};
	},
	toArrayTs: (type, value) => {
		if (!value) return { default: "" };
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return { default: stringifyArray(res, "ts", (v) => {
				return `"${escapeForTsLiteral(unescapeFromSqlDefault(v))}"`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Custom = {
	is: (_type) => {
		throw Error("Mocked");
	},
	drizzleImport: () => "customType",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: "",
			customType: type
		};
		return {
			default: `"${escapeForTsLiteral(value)}"`,
			customType: type
		};
	},
	toArrayTs: (type, value) => {
		if (!value) return {
			default: "",
			customType: type
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				default: stringifyArray(res, "ts", (v) => {
					return `"${escapeForTsLiteral(v)}"`;
				}),
				customType: type
			};
		} catch {
			return {
				default: `sql\`${escapeForSqlTemplate(value)}\``,
				customType: type
			};
		}
	}
};
const GeometryPoint = {
	is: (type) => /^\s*geometry\(point(?:,\d+)?\)(?:\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "geometry",
	defaultFromDrizzle: (value, mode, config) => {
		if (!value) return "";
		const srid = config ? Number(config) : void 0;
		let sridPrefix = srid ? `SRID=${srid};` : "";
		if (mode === "tuple") {
			const v = value;
			return v.length > 0 ? `'${sridPrefix}POINT(${v[0]} ${v[1]})'` : "";
		}
		if (mode === "object") {
			const v = value;
			return Object.values(v).length > 0 ? `'${sridPrefix}POINT(${v.x} ${v.y})'` : "";
		}
		throw new Error("unknown geometry type");
	},
	defaultArrayFromDrizzle: function(value, mode, config) {
		let res;
		const srid = config ? Number(config) : void 0;
		let sridPrefix = srid ? `SRID=${srid};` : "";
		if (mode === "tuple") res = stringifyTuplesArray(value, "sql", (x) => {
			return `${sridPrefix}POINT(${x[0]} ${x[1]})`;
		});
		else if (mode === "object") res = stringifyArray(value, "sql", (x, _depth) => {
			return `${sridPrefix}POINT(${x.x} ${x.y})`;
		});
		else throw new Error("unknown geometry type");
		return `'${res}'`;
	},
	defaultFromIntrospect: function(value) {
		try {
			const { point, srid } = parseEWKB(trimChar(value, "'"));
			value = `'${(srid ? `SRID=${srid};` : ``) + `POINT(${point[0]} ${point[1]})`}'`;
		} catch {}
		return value;
	},
	defaultArrayFromIntrospect: function(value) {
		try {
			const parsedArray = parseArray(trimChar(value, "'"));
			value = stringifyArray(parsedArray, "sql", (v) => {
				const { srid, point } = parseEWKB(v);
				return (srid ? `SRID=${srid};` : ``) + `POINT(${point[0]} ${point[1]})`;
			});
			value = wrapWith(value, "'");
		} catch {}
		return value;
	},
	toTs: function(type, value) {
		const options = { type: "point" };
		const sridOption = splitSqlType(type).options?.split(",")[1];
		if (sridOption) options.srid = Number(sridOption);
		if (!value) return {
			default: "",
			options
		};
		if (!value.includes("POINT(")) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		const sridInDef = value.startsWith("'SRID=") ? Number(value.split("SRID=")[1].split(";")[0]) : void 0;
		if (!sridOption && sridInDef) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		const [res1, res2] = value.split("POINT(")[1].split(")")[0].split(" ");
		return {
			default: `[${res1},${res2}]`,
			options
		};
	},
	toArrayTs: function(type, value) {
		const options = { type: "point" };
		const sridOption = splitSqlType(type).options?.split(",")[1];
		if (sridOption) options.srid = Number(sridOption);
		if (!value) return {
			default: "",
			options
		};
		let isDrizzleSql;
		const srids = [];
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			const def = stringifyArray(res, "ts", (v) => {
				if (v.includes("SRID=")) srids.push(Number(v.split("SRID=")[1].split(";")[0]));
				const [res1, res2] = value.split("POINT(")[1].split(")")[0].split(" ");
				if (!value.includes("POINT(")) isDrizzleSql = true;
				return `[${res1}, ${res2}]`;
			});
			if (!isDrizzleSql) isDrizzleSql = srids.some((it) => it !== srids[0]);
			if (!isDrizzleSql && !sridOption && srids.length > 0) isDrizzleSql = true;
			return {
				options,
				default: isDrizzleSql ? `sql\`${escapeForSqlTemplate(value)}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Inet = {
	is: (type) => /^\s*inet(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "inet",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		value = trimChar(value, "'");
		return {
			options,
			default: `"${value}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		try {
			const trimmed = trimChar(trimChar(value, ["(", ")"]), "'");
			const res = parseArray(trimmed);
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${v}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const typeFor = (type, isEnum) => {
	if (isEnum) return Enum;
	if (Int2.is(type)) return Int2;
	if (Int4.is(type)) return Int4;
	if (Int8.is(type)) return Int8;
	if (Bool.is(type)) return Bool;
	if (Uuid.is(type)) return Uuid;
	if (Real.is(type)) return Real;
	if (Float.is(type)) return Float;
	if (Decimal.is(type)) return Decimal;
	if (Bit.is(type)) return Bit;
	if (VarBit.is(type)) return VarBit;
	if (Timestamp.is(type)) return Timestamp;
	if (TimestampTZ.is(type)) return TimestampTZ;
	if (Time.is(type)) return Time;
	if (TimeTz.is(type)) return TimeTz;
	if (DateType.is(type)) return DateType;
	if (Char.is(type)) return Char;
	if (Varchar.is(type)) return Varchar;
	if (StringType.is(type)) return StringType;
	if (Jsonb.is(type)) return Jsonb;
	if (Interval.is(type)) return Interval;
	if (Vector.is(type)) return Vector;
	if (GeometryPoint.is(type)) return GeometryPoint;
	if (Inet.is(type)) return Inet;
	return Custom;
};
//#endregion
//#region src/dialects/cockroach/ddl.ts
const createDDL = () => create({
	schemas: { name: "string" },
	tables: {
		schema: "string",
		name: "string",
		isRlsEnabled: "boolean"
	},
	enums: {
		schema: "string",
		name: "string",
		values: "string[]"
	},
	columns: {
		schema: "string",
		table: "string",
		name: "string",
		type: "string",
		typeSchema: "string?",
		notNull: "boolean",
		dimensions: "number",
		default: "string?",
		generated: {
			type: ["stored", "virtual"],
			as: "string"
		},
		identity: {
			type: ["always", "byDefault"],
			increment: "string?",
			minValue: "string?",
			maxValue: "string?",
			startWith: "string?",
			cache: "number?"
		}
	},
	indexes: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: [{
			value: "string",
			isExpression: "boolean",
			asc: "boolean"
		}],
		isUnique: "boolean",
		where: "string?",
		method: "string?"
	},
	fks: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: "string[]",
		schemaTo: "string",
		tableTo: "string",
		columnsTo: "string[]",
		onUpdate: [
			"NO ACTION",
			"RESTRICT",
			"SET NULL",
			"CASCADE",
			"SET DEFAULT",
			null
		],
		onDelete: [
			"NO ACTION",
			"RESTRICT",
			"SET NULL",
			"CASCADE",
			"SET DEFAULT",
			null
		]
	},
	pks: {
		schema: "string",
		table: "string",
		name: "string",
		columns: "string[]",
		nameExplicit: "boolean"
	},
	checks: {
		schema: "string",
		table: "string",
		name: "string",
		value: "string"
	},
	sequences: {
		schema: "string",
		name: "string",
		incrementBy: "string?",
		minValue: "string?",
		maxValue: "string?",
		startWith: "string?",
		cacheSize: "number?"
	},
	roles: {
		name: "string",
		createDb: "boolean?",
		createRole: "boolean?"
	},
	policies: {
		schema: "string",
		table: "string",
		name: "string",
		as: ["PERMISSIVE", "RESTRICTIVE"],
		for: [
			"ALL",
			"SELECT",
			"INSERT",
			"UPDATE",
			"DELETE"
		],
		roles: "string[]",
		using: "string?",
		withCheck: "string?"
	},
	views: {
		schema: "string",
		name: "string",
		definition: "string?",
		withNoData: "boolean?",
		materialized: "boolean"
	}
}, {
	identity: {
		schemas: (r) => JSON.stringify([r.name]),
		tables: (r) => JSON.stringify([r.schema, r.name]),
		enums: (r) => JSON.stringify([r.schema, r.name]),
		columns: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		indexes: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		fks: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		pks: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		checks: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		sequences: (r) => JSON.stringify([r.schema, r.name]),
		roles: (r) => JSON.stringify([r.name]),
		policies: (r) => JSON.stringify([
			r.schema,
			r.table,
			r.name
		]),
		views: (r) => JSON.stringify([r.schema, r.name])
	},
	edges: {
		tables: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		enums: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		sequences: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		views: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		checks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		policies: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		columns: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "enums",
			cascade: false,
			when: (r) => !!r.typeSchema && r.typeSchema !== "pg_catalog",
			map: {
				schema: "typeSchema",
				name: "type"
			}
		}],
		indexes: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: {
					list: "columns",
					pick: "value",
					skipWhen: "isExpression"
				}
			}
		}],
		pks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		fks: [
			{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: { list: "columns" }
				}
			},
			{
				to: "tables",
				map: {
					schema: "schemaTo",
					name: "tableTo"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schemaTo",
					table: "tableTo",
					name: { list: "columnsTo" }
				}
			}
		]
	}
});
const tableFromDDL = (table, ddl) => {
	const filter = {
		schema: table.schema,
		table: table.name
	};
	const columns = ddl.columns.list(filter);
	const pk = ddl.pks.one(filter);
	const fks = ddl.fks.list(filter);
	const checks = ddl.checks.list(filter);
	const indexes = ddl.indexes.list(filter);
	const policies = ddl.policies.list(filter);
	return {
		...table,
		columns,
		pk,
		fks,
		checks,
		indexes,
		policies
	};
};
const interimToDDL = (schema) => {
	const ddl = createDDL();
	const errors = [];
	for (const it of schema.schemas) if (ddl.schemas.push(it).status === "CONFLICT") errors.push({
		type: "schema_name_duplicate",
		name: it.name
	});
	for (const it of schema.enums) if (ddl.enums.push(it).status === "CONFLICT") errors.push({
		type: "enum_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const it of schema.tables) if (ddl.tables.push(it).status === "CONFLICT") errors.push({
		type: "table_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const column of schema.columns) {
		const { pk: _1, pkName: _2, unique: _3, uniqueName: _4, ...rest } = column;
		if (ddl.columns.push(rest).status === "CONFLICT") errors.push({
			type: "column_name_duplicate",
			schema: column.schema,
			table: column.table,
			name: column.name
		});
	}
	for (const it of schema.indexes) {
		const { forPK: _, ...rest } = it;
		if (ddl.indexes.one({
			schema: it.schema,
			name: it.name
		})) errors.push({
			type: "index_duplicate",
			schema: it.schema,
			table: it.table,
			name: it.name
		});
		ddl.indexes.push(rest);
	}
	for (const it of schema.fks) {
		if (ddl.fks.one({
			schema: it.schema,
			name: it.name
		})) errors.push({
			type: "constraint_name_duplicate",
			schema: it.schema,
			table: it.table,
			name: it.name
		});
		ddl.fks.push(it);
	}
	for (const it of schema.pks) {
		if (ddl.pks.one({
			schema: it.schema,
			name: it.name
		})) errors.push({
			type: "constraint_name_duplicate",
			schema: it.schema,
			table: it.table,
			name: it.name
		});
		ddl.pks.push(it);
	}
	for (const column of schema.columns.filter((it) => it.pk)) {
		const name = column.pkName !== null ? column.pkName : defaultNameForPK(column.table);
		if (ddl.pks.one({
			schema: column.schema,
			table: column.table,
			name
		}) !== null) continue;
		ddl.pks.push({
			schema: column.schema,
			table: column.table,
			name,
			nameExplicit: column.pkName !== null,
			columns: [column.name]
		});
	}
	for (const column of schema.columns.filter((it) => it.unique)) {
		const name = column.uniqueName !== null ? column.uniqueName : defaultNameForUnique(column.table, column.name);
		if (ddl.indexes.one({
			schema: column.schema,
			table: column.table,
			name
		}) !== null) continue;
		ddl.indexes.push({
			table: column.table,
			name,
			isUnique: true,
			method: defaults.index.method,
			nameExplicit: !!column.uniqueName,
			where: null,
			schema: column.schema,
			columns: [{
				asc: true,
				isExpression: false,
				value: column.name
			}]
		});
	}
	for (const it of schema.checks) {
		if (ddl.checks.one({
			schema: it.schema,
			name: it.name
		})) errors.push({
			type: "constraint_name_duplicate",
			schema: it.schema,
			table: it.table,
			name: it.name
		});
		ddl.checks.push(it);
	}
	for (const it of schema.sequences) {
		if (ddl.sequences.one({
			schema: it.schema,
			name: it.name
		})) errors.push({
			type: "sequence_name_duplicate",
			schema: it.schema,
			name: it.name
		});
		ddl.sequences.push(it);
	}
	for (const it of schema.roles) if (ddl.roles.push(it).status === "CONFLICT") errors.push({
		type: "role_duplicate",
		name: it.name
	});
	for (const it of schema.policies) if (ddl.policies.push(it).status === "CONFLICT") errors.push({
		type: "policy_duplicate",
		schema: it.schema,
		table: it.table,
		policy: it.name
	});
	for (const it of schema.views) if (ddl.views.push(it).status === "CONFLICT") errors.push({
		type: "view_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const it of ddl.entities.list()) if (!ddl.entities.validate(it)) throw new Error(`Invalid entity: ${JSON.stringify(it)}`);
	return {
		ddl,
		errors
	};
};
function cockroachToRelationsPull(schema) {
	return Object.values(schema.tables.list()).map((table) => {
		const rawTable = tableFromDDL(table, schema);
		return {
			schema: rawTable.schema,
			foreignKeys: rawTable.fks,
			columns: rawTable.columns.map((it) => ({ name: it.name })),
			uniques: Object.values(rawTable.indexes).map((idx) => ({ columns: idx.columns.map((idxc) => {
				if (!idxc.isExpression && idx.isUnique) return idxc.value;
			}).filter((item) => item !== void 0) }))
		};
	});
}
//#endregion
//#region src/dialects/cockroach/snapshot.ts
const enumSchema$1 = objectType({
	name: stringType(),
	schema: stringType(),
	values: stringType().array()
}).strict();
const indexColumn$1 = objectType({
	expression: stringType(),
	isExpression: booleanType(),
	asc: booleanType(),
	nulls: stringType().optional(),
	opclass: stringType().optional()
});
const index$4 = objectType({
	name: stringType(),
	columns: indexColumn$1.array(),
	isUnique: booleanType(),
	with: recordType(stringType(), anyType()).optional(),
	method: stringType().default(defaults.index.method),
	where: stringType().optional(),
	concurrently: booleanType().default(false)
}).strict();
const fk$3 = objectType({
	name: stringType(),
	tableFrom: stringType(),
	columnsFrom: stringType().array(),
	tableTo: stringType(),
	schemaTo: stringType().optional(),
	columnsTo: stringType().array(),
	onUpdate: stringType().optional(),
	onDelete: stringType().optional()
}).strict();
const sequenceSchema$1 = objectType({
	name: stringType(),
	increment: stringType().optional(),
	minValue: stringType().optional(),
	maxValue: stringType().optional(),
	startWith: stringType().optional(),
	cache: stringType().optional(),
	cycle: booleanType().optional(),
	schema: stringType()
}).strict();
const identitySchema$1 = sequenceSchema$1.omit({ schema: true }).merge(objectType({ type: enumType(["always", "byDefault"]) }));
const roleSchema$1 = objectType({
	name: stringType(),
	createDb: booleanType().optional(),
	createRole: booleanType().optional(),
	inherit: booleanType().optional()
}).strict();
const column$4 = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	generated: objectType({
		type: literalType("stored"),
		as: stringType()
	}).optional(),
	identity: identitySchema$1.optional()
}).strict();
const checkConstraint$3 = objectType({
	name: stringType(),
	value: stringType()
}).strict();
const compositePK$4 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const uniqueConstraint$4 = objectType({
	name: stringType(),
	columns: stringType().array(),
	nullsNotDistinct: booleanType()
}).strict();
const policy$1 = objectType({
	name: stringType(),
	as: enumType(["PERMISSIVE", "RESTRICTIVE"]).optional(),
	for: enumType([
		"ALL",
		"SELECT",
		"INSERT",
		"UPDATE",
		"DELETE"
	]).optional(),
	to: stringType().array().optional(),
	using: stringType().optional(),
	withCheck: stringType().optional(),
	on: stringType().optional(),
	schema: stringType().optional()
}).strict();
const viewWithOption$1 = objectType({
	checkOption: enumType(["local", "cascaded"]).optional(),
	securityBarrier: booleanType().optional(),
	securityInvoker: booleanType().optional()
}).strict();
const matViewWithOption$1 = objectType({
	fillfactor: numberType().optional(),
	toastTupleTarget: numberType().optional(),
	parallelWorkers: numberType().optional(),
	autovacuumEnabled: booleanType().optional(),
	vacuumIndexCleanup: enumType([
		"auto",
		"off",
		"on"
	]).optional(),
	vacuumTruncate: booleanType().optional(),
	autovacuumVacuumThreshold: numberType().optional(),
	autovacuumVacuumScaleFactor: numberType().optional(),
	autovacuumVacuumCostDelay: numberType().optional(),
	autovacuumVacuumCostLimit: numberType().optional(),
	autovacuumFreezeMinAge: numberType().optional(),
	autovacuumFreezeMaxAge: numberType().optional(),
	autovacuumFreezeTableAge: numberType().optional(),
	autovacuumMultixactFreezeMinAge: numberType().optional(),
	autovacuumMultixactFreezeMaxAge: numberType().optional(),
	autovacuumMultixactFreezeTableAge: numberType().optional(),
	logAutovacuumMinDuration: numberType().optional(),
	userCatalogTable: booleanType().optional()
}).strict();
const mergedViewWithOption$1 = viewWithOption$1.merge(matViewWithOption$1).strict();
const view$3 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$4),
	definition: stringType().optional(),
	materialized: booleanType(),
	with: mergedViewWithOption$1.optional(),
	isExisting: booleanType(),
	withNoData: booleanType().optional(),
	using: stringType().optional(),
	tablespace: stringType().optional()
}).strict();
const table$4 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$4),
	indexes: recordType(stringType(), index$4),
	foreignKeys: recordType(stringType(), fk$3),
	compositePrimaryKeys: recordType(stringType(), compositePK$4),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$4).default({}),
	policies: recordType(stringType(), policy$1).default({}),
	checkConstraints: recordType(stringType(), checkConstraint$3).default({}),
	isRLSEnabled: booleanType().default(false).optional()
}).strict();
const schemaHash$4 = objectType({
	id: stringType(),
	prevId: stringType()
});
const kitInternals$3 = objectType({ tables: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({
	isArray: booleanType().optional(),
	dimensions: numberType().optional(),
	rawType: stringType().optional(),
	isDefaultAnExpression: booleanType().optional()
}).optional()) }).optional()) }).optional();
objectType({
	version: literalType("1"),
	dialect: literalType("cockroach"),
	tables: recordType(stringType(), table$4),
	enums: recordType(stringType(), enumSchema$1),
	schemas: recordType(stringType(), stringType()),
	views: recordType(stringType(), view$3).default({}),
	sequences: recordType(stringType(), sequenceSchema$1).default({}),
	roles: recordType(stringType(), roleSchema$1).default({}),
	policies: recordType(stringType(), policy$1).default({}),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$3
}).strict().merge(schemaHash$4);
const toJsonSnapshot$3 = (ddl, prevIds, renames) => {
	return {
		dialect: "cockroach",
		id: randomUUID(),
		prevIds,
		version: "1",
		ddl: ddl.entities.list(),
		renames
	};
};
const ddl$4 = createDDL();
const snapshotValidator$4 = validator({
	version: ["1"],
	dialect: ["cockroach"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => {
		const res = ddl$4.entities.validate(it);
		if (!res) console.error(JSON.stringify(it));
		return res;
	}),
	renames: array((_) => true)
});
const drySnapshot$2 = snapshotValidator$4.strict({
	version: "1",
	dialect: "cockroach",
	id: originUUID,
	prevIds: [],
	ddl: [],
	renames: []
});
//#endregion
//#region src/dialects/mysql/snapshot.ts
var snapshot_exports$1 = /* @__PURE__ */ __exportAll({
	drySnapshot: () => drySnapshot$1,
	kitInternals: () => kitInternals$2,
	schemaInternal: () => schemaInternal$1,
	schemaInternalV3: () => schemaInternalV3,
	schemaInternalV4: () => schemaInternalV4,
	schemaInternalV5: () => schemaInternalV5$1,
	snapshotValidator: () => snapshotValidator$3,
	toJsonSnapshot: () => toJsonSnapshot$2,
	view: () => view$2
});
const index$3 = objectType({
	name: stringType(),
	columns: stringType().array(),
	isUnique: booleanType(),
	using: enumType(["btree", "hash"]).optional(),
	algorithm: enumType([
		"default",
		"inplace",
		"copy"
	]).optional(),
	lock: enumType([
		"default",
		"none",
		"shared",
		"exclusive"
	]).optional()
}).strict();
const fk$2 = objectType({
	name: stringType(),
	tableFrom: stringType(),
	columnsFrom: stringType().array(),
	tableTo: stringType(),
	columnsTo: stringType().array(),
	onUpdate: stringType().optional(),
	onDelete: stringType().optional()
}).strict();
const column$3 = objectType({
	name: stringType(),
	type: stringType(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	autoincrement: booleanType().optional(),
	default: anyType().optional(),
	onUpdate: anyType().optional(),
	generated: objectType({
		type: enumType(["stored", "virtual"]),
		as: stringType()
	}).optional()
}).strict();
const tableV3$1 = objectType({
	name: stringType(),
	columns: recordType(stringType(), column$3),
	indexes: recordType(stringType(), index$3),
	foreignKeys: recordType(stringType(), fk$2)
}).strict();
const compositePK$3 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const uniqueConstraint$3 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const checkConstraint$2 = objectType({
	name: stringType(),
	value: stringType()
}).strict();
const tableV4$1 = objectType({
	name: stringType(),
	schema: stringType().optional(),
	columns: recordType(stringType(), column$3),
	indexes: recordType(stringType(), index$3),
	foreignKeys: recordType(stringType(), fk$2)
}).strict();
const table$3 = objectType({
	name: stringType(),
	columns: recordType(stringType(), column$3),
	indexes: recordType(stringType(), index$3),
	foreignKeys: recordType(stringType(), fk$2),
	compositePrimaryKeys: recordType(stringType(), compositePK$3),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$3).default({}),
	checkConstraint: recordType(stringType(), checkConstraint$2).default({})
}).strict();
const viewMeta = objectType({
	algorithm: enumType([
		"undefined",
		"merge",
		"temptable"
	]),
	sqlSecurity: enumType(["definer", "invoker"]),
	withCheckOption: enumType(["local", "cascaded"]).optional()
}).strict();
const view$2 = objectType({
	name: stringType(),
	columns: recordType(stringType(), column$3),
	definition: stringType().optional(),
	isExisting: booleanType()
}).strict().merge(viewMeta);
const kitInternals$2 = objectType({
	tables: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({ isDefaultAnExpression: booleanType().optional() }).optional()) }).optional()).optional(),
	indexes: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({ isExpression: booleanType().optional() }).optional()) }).optional()).optional()
}).optional();
const dialect$2 = literalType("mysql");
const schemaHash$3 = objectType({
	id: stringType(),
	prevIds: arrayType(stringType())
});
const schemaHashV6 = objectType({
	id: stringType(),
	prevId: stringType()
});
const schemaInternalV3 = objectType({
	version: literalType("3"),
	dialect: dialect$2,
	tables: recordType(stringType(), tableV3$1)
}).strict();
const schemaInternalV4 = objectType({
	version: literalType("4"),
	dialect: dialect$2,
	tables: recordType(stringType(), tableV4$1),
	schemas: recordType(stringType(), stringType())
}).strict();
const schemaInternalV5$1 = objectType({
	version: literalType("5"),
	dialect: dialect$2,
	tables: recordType(stringType(), table$3),
	schemas: recordType(stringType(), stringType()),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$2
}).strict();
const schemaInternal$1 = objectType({
	version: literalType("5"),
	dialect: dialect$2,
	tables: recordType(stringType(), table$3),
	views: recordType(stringType(), view$2).default({}),
	_meta: objectType({
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$2
}).strict();
schemaInternalV3.merge(schemaHash$3);
schemaInternalV4.merge(schemaHash$3);
schemaInternalV5$1.merge(schemaHash$3);
schemaInternal$1.merge(schemaHashV6);
schemaInternal$1.merge(schemaHash$3);
const tableSquashedV4$1 = objectType({
	name: stringType(),
	schema: stringType().optional(),
	columns: recordType(stringType(), column$3),
	indexes: recordType(stringType(), stringType()),
	foreignKeys: recordType(stringType(), stringType())
}).strict();
const tableSquashed$3 = objectType({
	name: stringType(),
	schema: stringType().optional(),
	columns: recordType(stringType(), column$3),
	indexes: recordType(stringType(), stringType()),
	foreignKeys: recordType(stringType(), stringType()),
	compositePrimaryKeys: recordType(stringType(), stringType()),
	uniqueConstraints: recordType(stringType(), stringType()).default({}),
	checkConstraints: recordType(stringType(), stringType()).default({})
}).strict();
const viewSquashed = view$2.omit({
	algorithm: true,
	sqlSecurity: true,
	withCheckOption: true
}).extend({ meta: stringType() });
objectType({
	version: literalType("5"),
	dialect: dialect$2,
	tables: recordType(stringType(), tableSquashed$3),
	views: recordType(stringType(), viewSquashed)
}).strict();
objectType({
	version: literalType("4"),
	dialect: dialect$2,
	tables: recordType(stringType(), tableSquashedV4$1),
	schemas: recordType(stringType(), stringType())
}).strict();
const ddl$3 = createDDL$1();
const snapshotValidator$3 = validator({
	version: ["6"],
	dialect: ["mysql"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => ddl$3.entities.validate(it)),
	renames: array((_) => true)
});
const toJsonSnapshot$2 = (ddl, prevIds, renames) => {
	return {
		dialect: "mysql",
		id: randomUUID(),
		prevIds,
		version: "6",
		ddl: ddl.entities.list(),
		renames
	};
};
const drySnapshot$1 = snapshotValidator$3.strict({
	version: "6",
	dialect: "mysql",
	id: originUUID,
	prevIds: [],
	ddl: [],
	renames: []
});
//#endregion
//#region src/dialects/ddl-canonical.ts
function canonical(value) {
	if (Array.isArray(value)) return value.map(canonical);
	if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([x], [y]) => x.localeCompare(y)).map(([k, v]) => [k, canonical(v)]));
	return value;
}
/**
* Turns the entities of a state into sorted strings, so that two states with the same entities give equal
* results. The order of the entities and of their fields does not change the result. The order inside an
* array changes the result, because it has a meaning for `enum.values` and `index.columns`.
*/
const normalizeDDL = (rows) => rows.map((e) => JSON.stringify(canonical(e))).sort();
//#endregion
//#region src/dialects/postgres/snapshot.ts
const indexV2 = objectType({
	name: stringType(),
	columns: recordType(stringType(), objectType({ name: stringType() })),
	isUnique: booleanType()
}).strict();
const columnV2 = objectType({
	name: stringType(),
	type: stringType(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	references: stringType().optional()
}).strict();
const tableV2 = objectType({
	name: stringType(),
	columns: recordType(stringType(), columnV2),
	indexes: recordType(stringType(), indexV2)
}).strict();
const enumSchemaV1 = objectType({
	name: stringType(),
	values: recordType(stringType(), stringType())
}).strict();
const enumSchema = objectType({
	name: stringType(),
	schema: stringType(),
	values: stringType().array()
}).strict();
objectType({
	version: literalType("2"),
	tables: recordType(stringType(), tableV2),
	enums: recordType(stringType(), enumSchemaV1)
}).strict();
const references = objectType({
	foreignKeyName: stringType(),
	table: stringType(),
	column: stringType(),
	onDelete: stringType().optional(),
	onUpdate: stringType().optional()
}).strict();
const columnV1 = objectType({
	name: stringType(),
	type: stringType(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	references: references.optional()
}).strict();
const tableV1 = objectType({
	name: stringType(),
	columns: recordType(stringType(), columnV1),
	indexes: recordType(stringType(), indexV2)
}).strict();
objectType({
	version: literalType("1"),
	tables: recordType(stringType(), tableV1),
	enums: recordType(stringType(), enumSchemaV1)
}).strict();
const indexColumn = objectType({
	expression: stringType(),
	isExpression: booleanType(),
	asc: booleanType(),
	nulls: stringType().optional(),
	opclass: stringType().optional()
});
const index$2 = objectType({
	name: stringType(),
	columns: indexColumn.array(),
	isUnique: booleanType(),
	with: recordType(stringType(), anyType()).optional(),
	method: stringType().default("btree"),
	where: stringType().optional(),
	concurrently: booleanType().default(false)
}).strict();
const indexV4 = objectType({
	name: stringType(),
	columns: stringType().array(),
	isUnique: booleanType(),
	with: recordType(stringType(), stringType()).optional(),
	method: stringType().default("btree"),
	where: stringType().optional(),
	concurrently: booleanType().default(false)
}).strict();
const indexV5 = objectType({
	name: stringType(),
	columns: stringType().array(),
	isUnique: booleanType(),
	with: recordType(stringType(), stringType()).optional(),
	method: stringType().default("btree"),
	where: stringType().optional(),
	concurrently: booleanType().default(false)
}).strict();
const indexV6 = objectType({
	name: stringType(),
	columns: stringType().array(),
	isUnique: booleanType(),
	with: recordType(stringType(), stringType()).optional(),
	method: stringType().default("btree"),
	where: stringType().optional(),
	concurrently: booleanType().default(false)
}).strict();
const fk$1 = objectType({
	name: stringType(),
	tableFrom: stringType(),
	columnsFrom: stringType().array(),
	tableTo: stringType(),
	schemaTo: stringType().optional(),
	columnsTo: stringType().array(),
	onUpdate: stringType().optional(),
	onDelete: stringType().optional()
}).strict();
const sequenceSchema = objectType({
	name: stringType(),
	increment: stringType().optional(),
	minValue: stringType().optional(),
	maxValue: stringType().optional(),
	startWith: stringType().optional(),
	cache: stringType().optional(),
	cycle: booleanType().optional(),
	schema: stringType()
}).strict();
const identitySchema = sequenceSchema.omit({ schema: true }).merge(objectType({ type: enumType(["always", "byDefault"]) }));
const roleSchema = objectType({
	name: stringType(),
	createDb: booleanType().optional(),
	createRole: booleanType().optional(),
	inherit: booleanType().optional()
}).strict();
const sequenceSquashed = objectType({
	name: stringType(),
	schema: stringType(),
	values: stringType()
}).strict();
const columnV7 = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	isUnique: anyType().optional(),
	uniqueName: stringType().optional(),
	nullsNotDistinct: booleanType().optional()
}).strict();
const column$2 = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	generated: objectType({
		type: literalType("stored"),
		as: stringType()
	}).optional(),
	identity: identitySchema.optional()
}).strict();
const checkConstraint$1 = objectType({
	name: stringType(),
	value: stringType()
}).strict();
const columnSquashed = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	default: anyType().optional(),
	isUnique: anyType().optional(),
	uniqueName: stringType().optional(),
	nullsNotDistinct: booleanType().optional(),
	generated: objectType({
		type: literalType("stored"),
		as: stringType()
	}).optional(),
	identity: stringType().optional()
}).strict();
const tableV3 = objectType({
	name: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), index$2),
	foreignKeys: recordType(stringType(), fk$1)
}).strict();
const compositePK$2 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const uniqueConstraint$2 = objectType({
	name: stringType(),
	columns: stringType().array(),
	nullsNotDistinct: booleanType()
}).strict();
const policy = objectType({
	name: stringType(),
	as: enumType(["PERMISSIVE", "RESTRICTIVE"]).optional(),
	for: enumType([
		"ALL",
		"SELECT",
		"INSERT",
		"UPDATE",
		"DELETE"
	]).optional(),
	to: stringType().array().optional(),
	using: stringType().optional(),
	withCheck: stringType().optional(),
	on: stringType().optional(),
	schema: stringType().optional()
}).strict();
const policySquashed = objectType({
	name: stringType(),
	values: stringType()
}).strict();
const viewWithOption = objectType({
	checkOption: enumType(["local", "cascaded"]).optional(),
	securityBarrier: booleanType().optional(),
	securityInvoker: booleanType().optional()
}).strict();
const matViewWithOption = objectType({
	fillfactor: numberType().optional(),
	toastTupleTarget: numberType().optional(),
	parallelWorkers: numberType().optional(),
	autovacuumEnabled: booleanType().optional(),
	vacuumIndexCleanup: enumType([
		"auto",
		"off",
		"on"
	]).optional(),
	vacuumTruncate: booleanType().optional(),
	autovacuumVacuumThreshold: numberType().optional(),
	autovacuumVacuumScaleFactor: numberType().optional(),
	autovacuumVacuumCostDelay: numberType().optional(),
	autovacuumVacuumCostLimit: numberType().optional(),
	autovacuumFreezeMinAge: numberType().optional(),
	autovacuumFreezeMaxAge: numberType().optional(),
	autovacuumFreezeTableAge: numberType().optional(),
	autovacuumMultixactFreezeMinAge: numberType().optional(),
	autovacuumMultixactFreezeMaxAge: numberType().optional(),
	autovacuumMultixactFreezeTableAge: numberType().optional(),
	logAutovacuumMinDuration: numberType().optional(),
	userCatalogTable: booleanType().optional()
}).strict();
const mergedViewWithOption = viewWithOption.merge(matViewWithOption).strict();
const view$1 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	definition: stringType().optional(),
	materialized: booleanType(),
	with: mergedViewWithOption.optional(),
	isExisting: booleanType(),
	withNoData: booleanType().optional(),
	using: stringType().optional(),
	tablespace: stringType().optional()
}).strict();
const tableV4 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), indexV4),
	foreignKeys: recordType(stringType(), fk$1)
}).strict();
const tableV5 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), indexV5),
	foreignKeys: recordType(stringType(), fk$1),
	compositePrimaryKeys: recordType(stringType(), compositePK$2),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$2).default({})
}).strict();
const tableV6 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), indexV6),
	foreignKeys: recordType(stringType(), fk$1),
	compositePrimaryKeys: recordType(stringType(), compositePK$2),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$2).default({})
}).strict();
const tableV7 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), columnV7),
	indexes: recordType(stringType(), index$2),
	foreignKeys: recordType(stringType(), fk$1),
	compositePrimaryKeys: recordType(stringType(), compositePK$2),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$2).default({})
}).strict();
const table$2 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), index$2),
	foreignKeys: recordType(stringType(), fk$1),
	compositePrimaryKeys: recordType(stringType(), compositePK$2),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$2).default({}),
	policies: recordType(stringType(), policy).default({}),
	checkConstraints: recordType(stringType(), checkConstraint$1).default({}),
	isRLSEnabled: booleanType().default(false).optional()
}).strict();
const schemaHash$2 = objectType({
	id: stringType(),
	prevIds: arrayType(stringType())
});
const schemaHashV7 = objectType({
	id: stringType(),
	prevId: stringType()
});
const kitInternals$1 = objectType({ tables: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({
	isArray: booleanType().optional(),
	dimensions: numberType().optional(),
	rawType: stringType().optional(),
	isDefaultAnExpression: booleanType().optional()
}).optional()) }).optional()) }).optional();
const pgSchemaInternalV3 = objectType({
	version: literalType("3"),
	dialect: literalType("pg"),
	tables: recordType(stringType(), tableV3),
	enums: recordType(stringType(), enumSchemaV1)
}).strict();
const pgSchemaInternalV4 = objectType({
	version: literalType("4"),
	dialect: literalType("pg"),
	tables: recordType(stringType(), tableV4),
	enums: recordType(stringType(), enumSchemaV1),
	schemas: recordType(stringType(), stringType())
}).strict();
const pgSchemaInternalV5 = objectType({
	version: literalType("5"),
	dialect: literalType("pg"),
	tables: recordType(stringType(), tableV5),
	enums: recordType(stringType(), enumSchemaV1),
	schemas: recordType(stringType(), stringType()),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$1
}).strict();
const pgSchemaInternalV6 = objectType({
	version: literalType("6"),
	dialect: literalType("postgresql"),
	tables: recordType(stringType(), tableV6),
	enums: recordType(stringType(), enumSchema),
	schemas: recordType(stringType(), stringType()),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$1
}).strict();
objectType({
	version: literalType("5"),
	dialect: literalType("pg"),
	tables: arrayType(table$2),
	enums: arrayType(enumSchemaV1),
	schemas: arrayType(objectType({ name: stringType() })),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	})
}).strict();
objectType({
	version: literalType("7"),
	dialect: literalType("postgresql"),
	tables: recordType(stringType(), tableV7),
	enums: recordType(stringType(), enumSchema),
	schemas: recordType(stringType(), stringType()),
	sequences: recordType(stringType(), sequenceSchema),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$1
}).strict();
const pgSchemaInternal = objectType({
	version: literalType("7"),
	dialect: literalType("postgresql"),
	tables: recordType(stringType(), table$2),
	enums: recordType(stringType(), enumSchema),
	schemas: recordType(stringType(), stringType()),
	views: recordType(stringType(), view$1).default({}),
	sequences: recordType(stringType(), sequenceSchema).default({}),
	roles: recordType(stringType(), roleSchema).default({}),
	policies: recordType(stringType(), policy).default({}),
	_meta: objectType({
		schemas: recordType(stringType(), stringType()),
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals$1
}).strict();
const tableSquashed$2 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), columnSquashed),
	indexes: recordType(stringType(), stringType()),
	foreignKeys: recordType(stringType(), stringType()),
	compositePrimaryKeys: recordType(stringType(), stringType()),
	uniqueConstraints: recordType(stringType(), stringType()),
	policies: recordType(stringType(), stringType()),
	checkConstraints: recordType(stringType(), stringType()),
	isRLSEnabled: booleanType().default(false)
}).strict();
const tableSquashedV4 = objectType({
	name: stringType(),
	schema: stringType(),
	columns: recordType(stringType(), column$2),
	indexes: recordType(stringType(), stringType()),
	foreignKeys: recordType(stringType(), stringType())
}).strict();
objectType({
	version: literalType("4"),
	dialect: literalType("pg"),
	tables: recordType(stringType(), tableSquashedV4),
	enums: recordType(stringType(), enumSchemaV1),
	schemas: recordType(stringType(), stringType())
}).strict();
objectType({
	version: literalType("6"),
	dialect: literalType("postgresql"),
	tables: recordType(stringType(), tableSquashed$2),
	enums: recordType(stringType(), enumSchema),
	schemas: recordType(stringType(), stringType())
}).strict();
objectType({
	version: literalType("7"),
	dialect: literalType("postgresql"),
	tables: recordType(stringType(), tableSquashed$2),
	enums: recordType(stringType(), enumSchema),
	schemas: recordType(stringType(), stringType()),
	views: recordType(stringType(), view$1),
	sequences: recordType(stringType(), sequenceSquashed),
	roles: recordType(stringType(), roleSchema).default({}),
	policies: recordType(stringType(), policySquashed).default({})
}).strict();
pgSchemaInternalV3.merge(schemaHash$2);
pgSchemaInternalV4.merge(schemaHash$2);
pgSchemaInternalV5.merge(schemaHash$2);
pgSchemaInternalV6.merge(schemaHash$2);
pgSchemaInternal.merge(schemaHashV7);
pgSchemaInternal.merge(schemaHash$2);
const ddl$2 = createDDL$2();
const definitions = ddl$2._.defs;
const isDelta = (it) => {
	if (it?.op === "create") return Object.hasOwn(definitions, it.row?.entityType) && ddl$2.entities.validate(it.row);
	if (![
		"drop",
		"alter",
		"rename"
	].includes(it?.op)) return false;
	if (typeof it.key !== "string" || !it.key.includes("\0")) return false;
	const [type] = parseEntityKey(it.key);
	if (!Object.hasOwn(definitions, type)) return false;
	if (it.op === "drop") return true;
	return typeof it.set === "object" && it.set !== null && Object.keys(it.set).every((field) => Object.hasOwn(definitions[type], field));
};
const isStringList = (it) => Array.isArray(it) && it.every((value) => typeof value === "string");
const footprintFields = /* @__PURE__ */ new Set([
	"statementType",
	"statementTarget",
	"writes",
	"reads",
	"sharedWrites",
	"sqlHash"
]);
const isFootprint = (it) => typeof it === "object" && it !== null && !Array.isArray(it) && Object.keys(it).every((field) => footprintFields.has(field)) && typeof it.statementType === "string" && isStringList(it.statementTarget) && it.statementTarget.length >= 2 && isStringList(it.writes) && (it.reads === void 0 || isStringList(it.reads)) && (it.sharedWrites === void 0 || isStringList(it.sharedWrites)) && (it.sqlHash === void 0 || typeof it.sqlHash === "string");
const footprints = array(isFootprint);
const baseValidator = validator({
	type: ["base"],
	version: ["10"],
	dialect: ["postgres"],
	id: "string",
	prevIds: array((it) => typeof it === "string"),
	ddl: array((it) => {
		const res = ddl$2.entities.validate(it);
		if (!res) console.error(JSON.stringify(it));
		return res;
	}),
	footprints
});
const diffValidator = validator({
	type: ["diff"],
	version: ["10"],
	dialect: ["postgres"],
	id: "string",
	prevIds: array((it) => typeof it === "string"),
	deltas: array(isDelta),
	footprints
});
const snapshotValidator$2 = { parse: (it) => it?.type === "diff" ? diffValidator.parse(it) : baseValidator.parse(it) };
const entityName = (json) => {
	const row = JSON.parse(json);
	return `${row.entityType} ${[
		row.schema,
		row.table,
		row.name
	].filter(Boolean).join(".")}`;
};
const stateDifference = (expected, reconstructed) => {
	const [a, b] = [normalizeDDL(expected.entities.list()), normalizeDDL(reconstructed.entities.list())];
	const [inA, inB] = [new Set(a), new Set(b)];
	const differing = a.find((it) => !inB.has(it)) ?? b.find((it) => !inA.has(it));
	return differing === void 0 ? void 0 : entityName(differing);
};
const toJsonBaseSnapshot = (ddl, prevIds, footprints) => {
	return {
		type: "base",
		version: "10",
		dialect: "postgres",
		id: randomUUID(),
		prevIds,
		footprints,
		ddl: ddl.entities.list()
	};
};
//#endregion
//#region src/dialects/singlestore/snapshot.ts
const index$1 = objectType({
	name: stringType(),
	columns: stringType().array(),
	isUnique: booleanType(),
	using: enumType(["btree", "hash"]).optional(),
	algorithm: enumType([
		"default",
		"inplace",
		"copy"
	]).optional(),
	lock: enumType([
		"default",
		"none",
		"shared",
		"exclusive"
	]).optional()
}).strict();
const column$1 = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	autoincrement: booleanType().optional(),
	default: anyType().optional(),
	onUpdate: anyType().optional(),
	generated: objectType({
		type: enumType(["stored", "virtual"]),
		as: stringType()
	}).optional()
}).strict();
const compositePK$1 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const uniqueConstraint$1 = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const table$1 = objectType({
	name: stringType(),
	columns: recordType(stringType(), column$1),
	indexes: recordType(stringType(), index$1),
	compositePrimaryKeys: recordType(stringType(), compositePK$1),
	uniqueConstraints: recordType(stringType(), uniqueConstraint$1).default({})
}).strict();
const kitInternals = objectType({
	tables: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({ isDefaultAnExpression: booleanType().optional() }).optional()) }).optional()).optional(),
	indexes: recordType(stringType(), objectType({ columns: recordType(stringType(), objectType({ isExpression: booleanType().optional() }).optional()) }).optional()).optional()
}).optional();
const dialect$1 = literalType("singlestore");
const schemaHashV1 = objectType({
	id: stringType(),
	prevId: stringType()
});
const schemaHash$1 = objectType({
	id: stringType(),
	prevIds: arrayType(stringType())
});
const schemaInternal = objectType({
	version: literalType("1"),
	dialect: dialect$1,
	tables: recordType(stringType(), table$1),
	_meta: objectType({
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: kitInternals
}).strict();
schemaInternal.merge(schemaHashV1);
schemaInternal.merge(schemaHash$1);
const tableSquashed$1 = objectType({
	name: stringType(),
	schema: stringType().optional(),
	columns: recordType(stringType(), column$1),
	indexes: recordType(stringType(), stringType()),
	compositePrimaryKeys: recordType(stringType(), stringType()),
	uniqueConstraints: recordType(stringType(), stringType()).default({})
}).strict();
objectType({
	version: literalType("1"),
	dialect: dialect$1,
	tables: recordType(stringType(), tableSquashed$1)
}).strict();
const ddl$1 = createDDL$1();
const snapshotValidator$1 = validator({
	version: ["2"],
	dialect: ["singlestore"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => ddl$1.entities.validate(it)),
	renames: array((_) => true)
});
const toJsonSnapshot$1 = (ddl, prevIds, renames) => {
	return {
		dialect: "singlestore",
		id: randomUUID(),
		prevIds,
		version: "2",
		ddl: ddl.entities.list(),
		renames
	};
};
const drySnapshot = snapshotValidator$1.strict({
	version: "2",
	dialect: "singlestore",
	id: originUUID,
	prevIds: [],
	ddl: [],
	renames: []
});
//#endregion
//#region src/dialects/sqlite/snapshot.ts
var snapshot_exports = /* @__PURE__ */ __exportAll({
	drySqliteSnapshot: () => drySqliteSnapshot,
	schemaInternalV5: () => schemaInternalV5,
	schemaInternalV6: () => schemaInternalV6,
	schemaV5: () => schemaV5,
	schemaV6: () => schemaV6,
	snapshotValidator: () => snapshotValidator,
	sqliteSchemaV5: () => sqliteSchemaV5,
	sqliteSchemaV6: () => sqliteSchemaV6,
	toJsonSnapshot: () => toJsonSnapshot,
	view: () => view
});
const index = objectType({
	name: stringType(),
	columns: stringType().array(),
	where: stringType().optional(),
	isUnique: booleanType()
}).strict();
const fk = objectType({
	name: stringType(),
	tableFrom: stringType(),
	columnsFrom: stringType().array(),
	tableTo: stringType(),
	columnsTo: stringType().array(),
	onUpdate: stringType().optional(),
	onDelete: stringType().optional()
}).strict();
const compositePK = objectType({
	columns: stringType().array(),
	name: stringType().optional()
}).strict();
const column = objectType({
	name: stringType(),
	type: stringType(),
	typeSchema: stringType().optional(),
	primaryKey: booleanType(),
	notNull: booleanType(),
	autoincrement: booleanType().optional(),
	default: coerce.string().optional(),
	generated: objectType({
		type: enumType(["stored", "virtual"]),
		as: stringType()
	}).optional()
}).strict();
const uniqueConstraint = objectType({
	name: stringType(),
	columns: stringType().array()
}).strict();
const checkConstraint = objectType({
	name: stringType(),
	value: stringType()
}).strict();
const table = objectType({
	name: stringType(),
	columns: recordType(stringType(), column),
	indexes: recordType(stringType(), index),
	foreignKeys: recordType(stringType(), fk),
	compositePrimaryKeys: recordType(stringType(), compositePK),
	uniqueConstraints: recordType(stringType(), uniqueConstraint).default({}),
	checkConstraints: recordType(stringType(), checkConstraint).default({})
}).strict();
const view = objectType({
	name: stringType(),
	columns: recordType(stringType(), column),
	definition: stringType().optional(),
	isExisting: booleanType()
}).strict();
const dialect = enumType(["sqlite"]);
const schemaHash = objectType({
	id: stringType(),
	prevIds: arrayType(stringType())
}).strict();
const schemaHashV5 = objectType({
	id: stringType(),
	prevId: stringType()
}).strict();
const schemaInternalV5 = objectType({
	version: literalType("5"),
	dialect,
	tables: recordType(stringType(), table),
	enums: objectType({}),
	_meta: objectType({
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	})
}).strict();
const latestVersion = literalType("7");
const schemaInternalV6 = objectType({
	version: literalType("6"),
	dialect,
	tables: recordType(stringType(), table),
	views: recordType(stringType(), view).default({}),
	enums: objectType({}),
	_meta: objectType({
		tables: recordType(stringType(), stringType()),
		columns: recordType(stringType(), stringType())
	}),
	internal: anyType()
}).strict();
const schemaV5 = schemaInternalV5.merge(schemaHashV5).strict();
const schemaV6 = schemaInternalV6.merge(schemaHashV5).strict();
schemaInternalV6.merge(schemaHash).strict();
const tableSquashed = objectType({
	name: stringType(),
	schema: stringType().optional(),
	columns: recordType(stringType(), column),
	indexes: recordType(stringType(), stringType()),
	foreignKeys: recordType(stringType(), stringType()),
	compositePrimaryKeys: recordType(stringType(), stringType()),
	uniqueConstraints: recordType(stringType(), stringType()).default({}),
	checkConstraints: recordType(stringType(), stringType()).default({})
}).strict();
objectType({
	version: latestVersion,
	dialect,
	tables: recordType(stringType(), tableSquashed),
	views: recordType(stringType(), view),
	enums: recordType(stringType(), objectType({
		name: stringType(),
		schema: stringType(),
		values: stringType().array()
	}).strict())
}).strict();
const sqliteSchemaV5 = schemaV5;
const sqliteSchemaV6 = schemaV6;
const toJsonSnapshot = (ddl, id, prevIds, renames) => {
	return {
		dialect: "sqlite",
		id,
		prevIds,
		version: "7",
		ddl: ddl.entities.list(),
		renames
	};
};
const ddl = createDDL$3();
const snapshotValidator = validator({
	version: ["7"],
	dialect: ["sqlite"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => ddl.entities.validate(it)),
	renames: array((_) => true)
});
const drySqliteSnapshot = snapshotValidator.strict({
	version: "7",
	dialect: "sqlite",
	id: originUUID,
	prevIds: [],
	ddl: [],
	renames: []
});
//#endregion
//#region src/utils/utils-node.ts
const prepareFilenames = (path) => {
	if (typeof path === "string") path = [path];
	const prefix = process.env.TEST_CONFIG_PATH_PREFIX || "";
	const skippedFiles = [];
	const res = [...path.reduce((result, cur) => {
		const globbed = import_glob.default.sync(`${prefix}${cur}`);
		for (const it of globbed) {
			const stats = lstatSync(it);
			const fileName = stats.isDirectory() ? null : resolve(it);
			const filenames = fileName ? [{
				path: fileName,
				stat: stats
			}] : readdirSync(it).map((file) => {
				const fullPath = join(resolve(it), file);
				return {
					path: fullPath,
					stat: lstatSync(fullPath)
				};
			});
			for (const { path: file, stat } of filenames) {
				if (stat.isDirectory()) continue;
				if (file.endsWith(".js") || file.endsWith(".mjs") || file.endsWith(".cjs") || file.endsWith(".jsx") || file.endsWith(".ts") || file.endsWith(".mts") || file.endsWith(".cts") || file.endsWith(".tsx")) result.add(file);
				else skippedFiles.push(file);
			}
		}
		return result;
	}, /* @__PURE__ */ new Set())];
	if (res.length === 0) throw new SchemaFilesNotFoundCliError(path);
	return res;
};
const assertV3OutFolder = (out) => {
	if (!existsSync(out)) return;
	if (existsSync(join(out, "meta/_journal.json"))) throw new MigrationsOutdatedCliError(out);
};
const prepareOutFolder = (out) => {
	if (!existsSync(out)) mkdirSync(out, { recursive: true });
	const snapshots = readdirSync(out).map((subdir) => join(out, subdir, "snapshot.json")).filter((filePath) => existsSync(filePath));
	snapshots.sort();
	return { snapshots };
};
/**
* Reads all snapshot files and returns the IDs of leaf nodes (nodes that are
* not referenced as a parent by any other node). When generating a new migration,
* these leaf IDs should be used as `prevIds` to merge all open branches.
*/
const findLeafSnapshotIds = (snapshots) => {
	if (snapshots.length === 0) return [];
	const allIds = /* @__PURE__ */ new Set();
	const referencedAsParent = /* @__PURE__ */ new Set();
	for (const file of snapshots) {
		const raw = JSON.parse(readFileSync(file, "utf8"));
		allIds.add(raw.id);
		for (const pid of raw.prevIds) referencedAsParent.add(pid);
	}
	const leafIds = [...allIds].filter((id) => !referencedAsParent.has(id));
	return leafIds.length > 0 ? leafIds : [Array.from(allIds).pop()];
};
const assertVersion = (obj, current) => {
	const version = "version" in obj ? Number(obj["version"]) : void 0;
	if (!version) return "unsupported";
	if (version > current) return "unsupported";
	if (version < current) return "nonLatest";
	return null;
};
const postgresValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 10);
	if (versionError) return { status: versionError };
	const res = snapshotValidator$2.parse(snapshot);
	if (!res.success) return {
		status: "malformed",
		errors: res.errors ?? []
	};
	return { status: "valid" };
};
const cockroachSnapshotValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 1);
	if (versionError) return { status: versionError };
	const res = snapshotValidator$4.parse(snapshot);
	if (!res.success) return {
		status: "malformed",
		errors: res.errors ?? []
	};
	return { status: "valid" };
};
const mysqlValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 6);
	if (versionError) return { status: versionError };
	const { success } = snapshotValidator$3.parse(snapshot);
	if (!success) return {
		status: "malformed",
		errors: []
	};
	return { status: "valid" };
};
const mssqlSnapshotValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 2);
	if (versionError) return { status: versionError };
	const res = snapshotValidator$5.parse(snapshot);
	if (!res.success) return {
		status: "malformed",
		errors: res.errors ?? []
	};
	return { status: "valid" };
};
const sqliteValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 7);
	if (versionError) return { status: versionError };
	const { success } = snapshotValidator.parse(snapshot);
	if (!success) return {
		status: "malformed",
		errors: []
	};
	return { status: "valid" };
};
const singlestoreValidator = (snapshot) => {
	const versionError = assertVersion(snapshot, 2);
	if (versionError) return { status: versionError };
	const { success } = snapshotValidator$1.parse(snapshot);
	if (!success) return {
		status: "malformed",
		errors: []
	};
	return { status: "valid" };
};
const assertSnapshotStatus = (snapshot, status) => {
	switch (status) {
		case "valid": return;
		case "unsupported": throw new CheckCliError("unsupported", `${snapshot} snapshot is of unsupported version, please update drizzle-kit`, { snapshot });
		case "nonLatest": throw new CheckCliError("non_latest", `${snapshot} is not of the latest version, please run "drizzle-kit up"`, { snapshot });
		case "malformed": throw new CheckCliError("malformed", `${snapshot} data is malformed. Restore the file from git, or fix the JSON in it by hand.`, { snapshot });
	}
};
const validatorForDialect = (dialect) => {
	switch (dialect) {
		case "postgresql": return postgresValidator;
		case "sqlite": return sqliteValidator;
		case "turso": return sqliteValidator;
		case "mysql": return mysqlValidator;
		case "singlestore": return singlestoreValidator;
		case "mssql": return mssqlSnapshotValidator;
		case "cockroach": return cockroachSnapshotValidator;
		case "duckdb": throw Error("duckdb validator is not implemented yet");
		default: assertUnreachable(dialect);
	}
};
const validateWithReport = (snapshots, dialect) => {
	const validator = validatorForDialect(dialect);
	return snapshots.reduce((accum, it) => {
		const raw = JSON.parse(readFileSync(it).toString());
		accum.rawMap[it] = raw;
		const res = validator(raw);
		if (res.status === "unsupported") throw new UnsupportedSnapshotVersionCliError(it);
		if (res.status === "malformed") {
			accum.malformed.push(it);
			return accum;
		}
		if (res.status === "nonLatest") accum.nonLatest.push(it);
		return accum;
	}, {
		malformed: [],
		nonLatest: [],
		rawMap: {}
	});
};
const normaliseSQLiteUrl = (it, type) => {
	if (type === "libsql") {
		if (it.startsWith("file:")) return it;
		try {
			if (parse(it).protocol === null) return `file:${it}`;
			return it;
		} catch {
			return `file:${it}`;
		}
	}
	if (type === "better-sqlite" || type === "@tursodatabase/database" || type === "bun") {
		if (it.startsWith("file:")) return it.substring(5);
		return it;
	}
	assertUnreachable(type);
};
const isBun = typeof globalThis.Bun !== "undefined";
const isDeno = typeof globalThis.Deno !== "undefined";
const loadModule = async (modulePath, { defaultExport = false } = {}) => {
	if (isBun || isDeno) {
		const mod = await import(pathToFileURL(modulePath).href);
		return defaultExport ? mod?.default ?? mod : mod;
	}
	const absoluteModulePath = isAbsolute(modulePath) ? modulePath : resolve(modulePath);
	const ext = extname(modulePath);
	const isTS = ext === ".ts" || ext === ".mts" || ext === ".cts";
	try {
		if (isTS) {
			const baseDir = dirname(absoluteModulePath);
			const { createJiti } = await import("./jiti-irX54dC3.js").then((m) => /* @__PURE__ */ __toESM(m.default, 1));
			const mod = await createJiti(baseDir, {
				interopDefault: true,
				tsconfigPaths: true,
				requireCache: false
			}).import(absoluteModulePath);
			return defaultExport ? mod?.default ?? mod : mod;
		}
		const mod = await import(pathToFileURL(absoluteModulePath).href);
		return defaultExport ? mod?.default ?? mod : mod;
	} catch (error) {
		if (!(error instanceof Error && "code" in error && error.code === "ERR_REQUIRE_ESM")) throw error;
		throw new Error(`Loading ${modulePath} failed because this Node version cannot require() an ESM module. drizzle-kit requires Node.js ^20.19.0 || >=22.12.0, and this Node version is ${process.version}. Upgrade Node.js to a version in that range.`, { cause: error });
	}
};
//#endregion
export { typesCommutative as $, createDDL as A, defaultsCommutative as B, snapshotValidator$3 as C, snapshotValidator$4 as D, drySnapshot$2 as E, defaultNameForFK as F, minRangeForIdentityBasedOn as G, isDefaultAction as H, defaultNameForPK as I, splitSqlType as J, parseOnType as K, defaultNameForUnique as L, tableFromDDL as M, GeometryPoint as N, toJsonSnapshot$3 as O, defaultForColumn as P, typeFor as Q, defaultToSQL as R, drySnapshot$1 as S, toJsonSnapshot$2 as T, isSystemNamespace as U, indexName as V, maxRangeForIdentityBasedOn as W, stringFromIdentityProperty as X, stringFromDatabaseIdentityProperty as Y, trimDefaultValueSuffix as Z, snapshotValidator$1 as _, normaliseSQLiteUrl as a, stateDifference as b, validateWithReport as c, snapshotValidator as d, snapshot_exports as f, drySnapshot as g, toJsonSnapshot as h, loadModule as i, interimToDDL as j, cockroachToRelationsPull as k, validatorForDialect as l, sqliteSchemaV6 as m, assertV3OutFolder as n, prepareFilenames as o, sqliteSchemaV5 as p, parseViewDefinition as q, findLeafSnapshotIds as r, prepareOutFolder as s, assertSnapshotStatus as t, drySqliteSnapshot as u, toJsonSnapshot$1 as v, snapshot_exports$1 as w, toJsonBaseSnapshot as x, snapshotValidator$2 as y, defaults as z };
