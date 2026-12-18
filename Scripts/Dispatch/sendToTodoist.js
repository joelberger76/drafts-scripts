// Send to Todoist
// Send each line of the draft to Todoist as a task, parsed with Todoist's
// quick add syntax: due dates, {deadline}, #project, /section, @label,
// p1 to p4, and "// description" at the end.
//
// - List markers ("- ", "* ", "1. ", "- [ ] ") are stripped. Markdown headings
//   and blank lines are skipped.
// - Indented lines under a task become its description.
// - #project and @label match existing names by partial, case-insensitive
//   text, so "#groc" finds "Groceries". When more than one name matches, or
//   none does, a prompt asks which to use. When none matches, the prompt can
//   also keep the word as typed (for "issue #42"). All prompts happen before
//   anything is sent.
//
// Drafts handles the Todoist sign-in. The action's "After success" setting
// trashes the draft. If any task fails, the sent tasks are removed from the
// draft, the failed ones stay, and the action fails, so running it again
// retries only what failed.

const API = "https://api.todoist.com/api/v1";
const todoist = Todoist.create();

// Read the draft into tasks, each with its description and original lines.
function parseDraft(content) {
   const tasks = [];
   let current = null; // the task indented lines attach to, reset by headings
   for (const line of content.split("\n")) {
      if (line.trim().length === 0) continue;
      if (/^(\t| {2,})/.test(line) && current) {
         current.description.push(line.trim());
         current.lines.push(line);
      }
      else if (/^\s*#{1,6}\s/.test(line)) {
         current = null;
      }
      else {
         const text = line.trim().replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "");
         if (text.length > 0) {
            current = { text: text, description: [], lines: [line] };
            tasks.push(current);
         }
      }
   }
   return tasks;
}

// Fetch every page of a list endpoint and return the names in it.
function fetchNames(path) {
   const names = [];
   let cursor = null;
   do {
      const parameters = { limit: "200" };
      if (cursor) parameters.cursor = cursor;
      const response = todoist.request({ method: "GET", url: API + path, parameters: parameters });
      if (response.statusCode !== 200) {
         throw new Error(`Could not load ${path} from Todoist (${response.statusCode}): ${response.responseText}`);
      }
      const data = response.responseData;
      for (const item of data.results) names.push(item.name);
      cursor = data.next_cursor;
   } while (cursor);
   return names;
}

const KEEP_TEXT = {};

// Ask which name to use. Returns undefined if cancelled, or KEEP_TEXT if
// allowKeep is set and the text should be left as typed.
function choose(kind, query, options, message, allowKeep) {
   const p = Prompt.create();
   p.title = `Which ${kind} for "${query}"?`;
   p.message = message;
   p.addSelect("choice", kind, options, [options[0]], false);
   p.addButton("Use");
   if (allowKeep) p.addButton("Keep as text");
   if (!p.show()) return undefined;
   if (p.buttonPressed === "Keep as text") return KEEP_TEXT;
   return p.fieldValues["choice"][0];
}

// Find the existing name for a partial query, prompting when unclear.
function resolveName(kind, query, names) {
   const q = query.toLowerCase();
   const exact = names.filter(n => n.toLowerCase() === q);
   if (exact.length === 1) return exact[0];
   const partial = names.filter(n => n.toLowerCase().includes(q));
   if (partial.length === 1) return partial[0];
   if (partial.length > 1) return choose(kind, query, partial, `More than one ${kind} matches.`);
   if (names.length === 0) return KEEP_TEXT;
   return choose(kind, query, [...names].sort(), `No ${kind} matches. Pick one, keep "${query}" as text, or cancel to stop without sending anything.`, true);
}

// Replace each #project and @label in the task part of the text with the
// exact existing name, escaped for quick add. Returns undefined if cancelled.
function resolveTokens(text, lists, resolved) {
   const split = text.search(/\s\/\/\s/);
   let head = split === -1 ? text : text.slice(0, split);
   const tail = split === -1 ? "" : text.slice(split);
   let cancelled = false;
   head = head.replace(/(^|\s)([#@])((?:\\ |[^\s#@])+)/g, (match, space, sigil, raw) => {
      if (cancelled) return match;
      const query = raw.replace(/\\ /g, " ");
      const kind = sigil === "#" ? "project" : "label";
      const key = sigil + query.toLowerCase();
      if (!(key in resolved)) {
         if (!lists[kind]) lists[kind] = fetchNames(kind === "project" ? "/projects" : "/labels");
         resolved[key] = resolveName(kind, query, lists[kind]);
      }
      if (resolved[key] === undefined) {
         cancelled = true;
         return match;
      }
      if (resolved[key] === KEEP_TEXT) return match;
      return space + sigil + resolved[key].replace(/ /g, "\\ ");
   });
   return cancelled ? undefined : head + tail;
}

// Move an inline "// description" into the description lines, so the two
// don't compete when both are present.
function splitInlineDescription(task) {
   const match = task.text.match(/^(.*?)\s\/\/\s(.*)$/);
   if (match && task.description.length > 0) {
      task.text = match[1];
      task.description.unshift(match[2]);
   }
}

// Send one task. Returns false if it was not created. Problems after the
// task exists go in warnings instead, since resending would duplicate it.
function send(task, warnings) {
   // quickAdd returns the created task.
   const created = todoist.quickAdd(task.text);
   if (!created) {
      console.log(`Failed: ${task.text}\n${todoist.lastError}`);
      return false;
   }
   console.log(`Sent: ${task.text}`);
   if (task.description.length > 0) {
      // Drafts' updateTask refuses an update without "content", so resend it unchanged.
      const options = { content: created.content, description: task.description.join("\n") };
      if (!created.id || !todoist.updateTask(created.id, options)) {
         const detail = `Task id: ${created.id}. Error: ${todoist.lastError}.`;
         console.log(`Description failed for: ${task.text}\n${detail}`);
         warnings.push(`"${task.text}" was sent without its description.\n${detail}`);
      }
   }
   return true;
}

function main() {
   const tasks = parseDraft(draft.content);
   if (tasks.length === 0) {
      alert("This draft has no tasks to send.");
      context.cancel();
      return;
   }

   const lists = {};
   const resolved = {};
   for (const task of tasks) {
      splitInlineDescription(task);
      const text = resolveTokens(task.text, lists, resolved);
      if (text === undefined) {
         context.cancel("Cancelled. Nothing was sent.");
         return;
      }
      task.text = text;
   }

   const warnings = [];
   const failed = tasks.filter(task => {
      try {
         return !send(task, warnings);
      }
      catch (error) {
         console.log(`Failed: ${task.text}\n${error.message}\n${error.stack}`);
         return true;
      }
   });
   if (warnings.length > 0) alert(warnings.join("\n\n"));
   if (failed.length > 0) {
      draft.content = failed.map(task => task.lines.join("\n")).join("\n");
      draft.update();
      context.fail(`${failed.length} of ${tasks.length} tasks failed to send. They are left in the draft.`);
   }
}

try {
   main();
}
catch (error) {
   console.log(`${error.message}\n${error.stack}`);
   alert(error.message);
   context.fail(error.message);
}
