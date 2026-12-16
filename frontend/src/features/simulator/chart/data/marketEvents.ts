export type MarketChartEventCategory =
  | "geopolitical"
  | "economic"
  | "company"
  | "market";

export interface MarketChartEvent {
  date: string;
  title: string;
  category?: MarketChartEventCategory;
  symbols?: readonly string[];
  sourceUrl?: string;
}

export const MARKET_CHART_EVENTS:
  readonly MarketChartEvent[] = [
    {
      date: "2017-01-20",
      title: "Trump begins first term",
      category: "market",
      sourceUrl:
        "https://www.usa.gov/inauguration",
    },
    {
      date: "2020-03-11",
      title: "COVID-19 pandemic",
      category: "market",
    },
    {
      date: "2020-03-23",
      title: "Fed announces unlimited asset purchases",
      category: "economic",
      sourceUrl:
        "https://www.federalreserve.gov/newsevents/pressreleases/monetary20200323a.htm",
    },
    {
      date: "2020-11-03",
      title: "Election Day (Biden)",
      category: "market",
      sourceUrl:
        "https://www.archives.gov/electoral-college/2020",
    },
    {
      date: "2020-11-09",
      title: "Pfizer vaccine efficacy above 90%",
      category: "market",
      sourceUrl:
        "https://www.pfizer.com/news/press-release/press-release-detail/pfizer-and-biontech-announce-vaccine-candidate-against",
    },
    {
      date: "2021-01-20",
      title: "Biden begins term",
      category: "market",
      sourceUrl:
        "https://www.usa.gov/inauguration",
    },
    {
      date: "2022-02-24",
      title: "Russia invades Ukraine",
      category: "geopolitical",
    },
    {
      date: "2022-06-10",
      title: "U.S. CPI inflation reaches 8.6%",
      category: "economic",
      sourceUrl:
        "https://www.bls.gov/news.release/archives/cpi_06102022.htm",
    },
    {
      date: "2022-09-21",
      title: "Fed raises rates by 75 basis points",
      category: "economic",
      sourceUrl:
        "https://www.federalreserve.gov/newsevents/pressreleases/monetary20220921a.htm",
    },
    {
      date: "2022-11-10",
      title: "U.S. CPI inflation slows to 7.7%",
      category: "economic",
      sourceUrl:
        "https://www.bls.gov/news.release/archives/cpi_11102022.htm",
    },
    {
      date: "2023-03-10",
      title: "Silicon Valley Bank collapses",
      category: "economic",
      sourceUrl:
        "https://www.fdic.gov/news/press-releases/2023/pr23016.html",
    },
    {
      date: "2023-03-12",
      title: "U.S. guarantees bank depositors",
      category: "economic",
      sourceUrl:
        "https://www.federalreserve.gov/newsevents/pressreleases/monetary20230312b.htm",
    },
    {
      date: "2023-03-22",
      title: "Fed raises rates amid banking stress",
      category: "economic",
      sourceUrl:
        "https://www.federalreserve.gov/newsevents/pressreleases/monetary20230322a.htm",
    },
    {
      date: "2024-06-10",
      title: "Apple Intelligence announced",
      category: "company",
      symbols: ["AAPL"],
    },
    {
      date: "2024-09-18",
      title: "Fed cuts rates by 50 basis points",
      category: "economic",
      sourceUrl:
        "https://www.federalreserve.gov/newsevents/pressreleases/monetary20240918a.htm",
    },
    {
      date: "2024-11-05",
      title: "Election Day (Trump)",
      category: "market",
      sourceUrl:
        "https://www.archives.gov/electoral-college/key-dates",
    },
    {
      date: "2025-01-20",
      title: "Trump begins second term",
      category: "market",
      sourceUrl:
        "https://www.archives.gov/electoral-college/key-dates",
    },
    {
      date: "2025-04-02",
      title: "U.S. announces reciprocal tariffs",
      category: "economic",
      sourceUrl:
        "https://www.whitehouse.gov/fact-sheets/2025/04/fact-sheet-president-donald-j-trump-declares-national-emergency-to-increase-our-competitive-edge-protect-our-sovereignty-and-strengthen-our-national-and-economic-security/",
    },
    {
      date: "2026-02-28",
      title: "Khamenei Killed",
      category: "geopolitical",
    },
    {
      date: "2026-11-03",
      title: "Democrats Elected",
      category: "market",
    },
  ];