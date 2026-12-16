import json, re, sys
base = sys.argv[1]

def js_to_json(src):
    src = src[src.index("Object.assign(window.QB_EXTRA || {},") + len("Object.assign(window.QB_EXTRA || {},"):]
    src = src[:src.rindex(")")]
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c == '"':
            j = i + 1
            while src[j] != '"':
                j += 2 if src[j] == "\\" else 1
            out.append(src[i:j+1]); i = j + 1
        elif c.isalpha():
            j = i
            while src[j].isalnum() or src[j] == "_": j += 1
            out.append('"%s"' % src[i:j]); i = j
        else:
            out.append(c); i += 1
    return json.loads("".join(out))

data = open(base + "/data.js", encoding="utf-8").read()
books = json.loads(data[data.index("= [") + 2:].strip().rstrip(";"))
ids = [b[0] for b in books]
E = {}
for f in ("extra-at.js", "extra-nt.js"):
    E.update(js_to_json(open(base + "/" + f, encoding="utf-8").read()))
err = []
for b in books:
    x = E.get(b[0])
    if not x: err.append("manca " + b[0]); continue
    for k in "aetskop":
        if k not in x or not x[k]: err.append(f"{b[0]}: manca {k}")
    if len(x["q"]) != 5: err.append(f"{b[0]}: {len(x['q'])} domande extra")
    allq = b[4] + x["q"]
    texts = [q[0] for q in allq]
    if len(set(texts)) != len(texts): err.append(f"{b[0]}: domanda duplicata")
    for q in x["q"]:
        if len(q) != 6 or not all(isinstance(s, str) and s.strip() for s in q): err.append(f"{b[0]}: forma errata {q[0][:40]}")
        if len(set(q[1:5])) != 4: err.append(f"{b[0]}: opzioni duplicate {q[0][:40]}")
    if len(x["p"]) < 2: err.append(f"{b[0]}: pochi spunti")
extra = set(E) - set(ids)
if extra: err.append("id sconosciuti: " + ", ".join(sorted(extra)))
print("libri", len(books), "schede", len(E), "domande totali", sum(len(b[4]) + len(E.get(b[0], {}).get("q", [])) for b in books))
print("\n".join(err) or "tutto ok")
