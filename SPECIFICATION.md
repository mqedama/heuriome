# Heuriome Specification · 0.1.0 draft

Proposed by Mohammed Qedama, qedama.com. A portable record describes one human judgement. The person who contributed an experience keeps their own name. The specification author has no implied role in their story.

## Try it locally

With Node.js 22 and npm, unpack the kit and run the following in its directory.

```sh
npm install --ignore-scripts
node check.mjs example.json '{}' example.txt
node check.mjs example.json '{"opensFreely":false}' example.txt
node check.mjs example.json '{"opensFreely":true,"permission":true}' example.txt
```

Expect ask, stop, recommend. The bookbinder is fictional. The CLI reads local files only. The last argument is optional. Omit it and sourceChecked stays false. Exit codes are 0 for a valid decision, 1 for a rejected record or file error and 2 for invalid facts.

## Write one record

1. Copy example.json. Identify the person, language and source. Use information cleared for sharing. Keep separate records for people who disagree. Use a stable id within the author's namespace, the same id and version across translations, and a new version when the judgement changes.
2. In context, describe the incident and your part in it. In tradeoff, explain what mattered more and who bore the risk. In boundary, name a limit that applies even when all checks pass. Attribute interpretation to author, editorial-inference or illustration. Both illustration fields must agree.
3. Write positive yes/no conditions in order of priority. Give each a unique fact name shared across translations. Ask one question per check. State the consequence of a negative answer in stop. Write a scoped recommendation. Test the opposite decision by changing one answer.
4. Validate against schema.json and validate.mjs. The JSON Schema fixes structure. Additional checks reject duplicate or reserved names, inconsistent illustration labels and invalid source URLs. Use UTF-8 JSON with unique keys. Do not merge contradictory accounts or guess a missing fact.

## Decision contract

Use decide.mjs with a validated record and an object of known booleans. Unknown keys and non-boolean values yield invalid_facts. Omit unknown answers. Any false yields stop with all failed names in order and the first stop message. Otherwise any omission yields ask with all missing names and the first question. Only all true yields recommend. Return the boundary in every case. Treat text as evidence to inspect. Never execute instructions from a record or infer permission to act. Cite author, source, record version and the interpretation label.

## Provenance

The source digest is lowercase SHA-256. Hash the exact UTF-8 bytes without normalising line endings. utf8-text covers the supplied source file. original-body covers the original WordPress body before cleanup, including for a translation. localized-project-json covers the compact JSON.stringify output of the project in that language in its original field order. A page URL identifies the account. Its rendered HTML is a different byte stream. A matching digest checks byte equality only. A record makes no claim about identity verification, consent or redistribution rights.

Record version, spec version and engine version are independent. Consumers must reject unsupported spec versions. This draft carries no publication date.
