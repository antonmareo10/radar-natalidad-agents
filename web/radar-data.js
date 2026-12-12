/* Radar de natalidad municipal — the published open API (api/v1/, static JSON) as one data object.
   The page's agents, the bridge that other agent sites load and the MCP server all read the
   radar through this class, so they cannot give different figures. It computes nothing: it
   fetches the files the Python model wrote and finds municipalities by name. */

const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9ñ]+/g, " ").trim();

export class RadarData {
  /**
   * :param base: URL of the folder that holds index.html, with a slash at the end.
   * :param fetchImpl: fetch to use (tests and the MCP server pass their own).
   */
  constructor(base, fetchImpl = null) {
    this.base = base;
    this.api = new URL("api/v1/", base).href;
    this.fetchImpl = fetchImpl;
    this.index = null;
    this.region = null;
    this.cache = new Map();
    this.loading = null;
  }

  async json(path) {
    const f = this.fetchImpl || globalThis.fetch;
    const res = await f(new URL(path, this.api).href);
    if (!res.ok) throw new Error(`Could not read ${path}: HTTP ${res.status}`);
    return res.json();
  }

  /** Load the index and the regional totals once. */
  load() {
    if (!this.loading) {
      this.loading = Promise.all([this.json("index.json"), this.json("region.json")]).then(([index, region]) => {
        this.index = index;
        this.region = region;
        this.byCode = new Map(index.municipios.map(m => [m.cmun, m]));
        return this;
      });
      // A failed load may be tried again.
      this.loading.catch(() => { this.loading = null; });
    }
    return this.loading;
  }

  get baseCourse() { return this.index.datos.curso_base; }
  get firstGradeCourses() { return this.index.datos.cursos_prevision_1o; }
  get preschoolCourses() { return this.index.datos.cursos_prevision_infantil; }

  /** One municipality's file, by its 5-digit INE code. */
  async municipality(code) {
    if (!this.byCode.has(code)) throw new Error(`Unknown municipality code ${code}`);
    if (!this.cache.has(code)) this.cache.set(code, this.json(`municipios/${code}.json`));
    return this.cache.get(code);
  }

  /**
   * Find municipalities by name or code. Accents, case and the order of an article
   * ("Álamo, El") do not matter. Those with a primary school come first.
   *
   * :return: Index entries, best match first; empty when nothing matches.
   */
  search(query) {
    const raw = String(query || "").trim();
    if (/^\d{5}$/.test(raw)) return this.byCode.has(raw) ? [this.byCode.get(raw)] : [];
    let q = fold(raw).replace(/^(?:ayuntamiento|municipio|town|city|village) (?:de |of )?/, "");
    const flipped = q.match(/^(.*) (el|la|los|las)$/);
    if (flipped) q = `${flipped[2]} ${flipped[1]}`;
    if (!q) return [];
    const all = this.index.municipios;
    const name = m => fold(m.municipio);
    const bare = m => name(m).replace(/^(?:el|la|los|las) /, "");
    const school = (a, b) => Number(b.tiene_colegio) - Number(a.tiene_colegio) || name(a).length - name(b).length;
    const exact = all.filter(m => name(m) === q || bare(m) === q);
    if (exact.length) return exact;
    const starts = all.filter(m => name(m).startsWith(q) || bare(m).startsWith(q)).sort(school);
    const inside = all.filter(m => !starts.includes(m) && name(m).includes(q)).sort(school);
    const found = [...starts, ...inside];
    if (found.length) return found;
    // The question may carry more words than the name: "Fuenlabrada (Madrid)", "the town of Getafe".
    // The one named first wins: in "Fuenlabrada (Madrid)", Madrid is the region, not the city.
    const at = m => ` ${q} `.indexOf(` ${name(m)} `);
    return all.filter(m => name(m).length >= 4 && at(m) >= 0).sort((a, b) => at(a) - at(b));
  }
}

let shared = null;
/** The page's own data object, rooted at the folder of this module. */
export function radarData() {
  if (!shared) shared = new RadarData(new URL("./", import.meta.url).href);
  return shared;
}
