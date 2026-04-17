const CIK_MAP = {
  AAPL:"0000320193",MSFT:"0000789019",GOOGL:"0001652044",GOOG:"0001652044",AMZN:"0001018724",NVDA:"0001045810",META:"0001326801",TSLA:"0001318605",JPM:"0000019617",V:"0001403161",JNJ:"0000200406",WMT:"0000104169",PG:"0000080424",MA:"0001141391",UNH:"0000731766",HD:"0000354950",DIS:"0001744489",NFLX:"0001065280",ADBE:"0000796343",CRM:"0001108524",PYPL:"0001633917",INTC:"0000050863",AMD:"0000002488",QCOM:"0000804328",AVGO:"0001649338",COST:"0000909832",PEP:"0000077476",KO:"0000021344",MRK:"0000310158",NKE:"0000320187",MCD:"0000063908",BA:"0000012927",GS:"0000886982",MS:"0000895421",BAC:"0000070858",WFC:"0000072971",XOM:"0000034088",CVX:"0000093410",LLY:"0000059478",PFE:"0000078003",ABBV:"0001551152",MRNA:"0001682852",SOFI:"0001818874",PLTR:"0001321655",SNOW:"0001640147",NET:"0001477333",CRWD:"0001535527",PANW:"0001327567",ROKU:"0001428439",RBLX:"0001315098",T:"0000732717",VZ:"0000732712",F:"0000037996",GM:"0001467858",RIVN:"0001874178",COIN:"0001679788",UBER:"0001543151",ABNB:"0001559720",SQ:"0001512673",SHOP:"0001594805"
};

const TAGS = {
  revenue:["Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","SalesRevenueNet","RevenueFromContractWithCustomerIncludingAssessedTax","InterestAndDividendIncomeOperating"],
  cogs:["CostOfGoodsAndServicesSold","CostOfRevenue"],
  sga:["SellingGeneralAndAdministrativeExpense","GeneralAndAdministrativeExpense"],
  rd:["ResearchAndDevelopmentExpense"],
  depreciation:["DepreciationDepletionAndAmortization","DepreciationAndAmortization"],
  interestExp:["InterestExpense","InterestExpenseDebt"],
  netIncome:["NetIncomeLoss","ProfitLoss"],
  cash:["CashAndCashEquivalentsAtCarryingValue","CashCashEquivalentsAndShortTermInvestments"],
  accountsReceivable:["AccountsReceivableNetCurrent","AccountsReceivableNet"],
  inventory:["InventoryNet","Inventories"],
  totalCurrentAssets:["AssetsCurrent"],
  ppe:["PropertyPlantAndEquipmentNet"],
  goodwill:["Goodwill"],
  totalAssets:["Assets"],
  accountsPayable:["AccountsPayableCurrent","AccountsPayableAndAccruedLiabilitiesCurrent"],
  currentDebt:["ShortTermBorrowings","LongTermDebtCurrent","DebtCurrent"],
  totalCurrentLiabilities:["LiabilitiesCurrent"],
  longTermDebt:["LongTermDebtNoncurrent","LongTermDebt"],
  totalLiabilities:["Liabilities"],
  totalEquity:["StockholdersEquity","StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
  capex:["PaymentsToAcquirePropertyPlantAndEquipment"],
  dividends:["PaymentsOfDividends","PaymentsOfDividendsCommonStock"],
  sharesOut:["CommonStockSharesOutstanding","EntityCommonStockSharesOutstanding"],
  tax:["IncomeTaxExpenseBenefit"],
  pretax:["IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest"]
};

function xGet(facts, tags, unit) {
  const gaap = facts["us-gaap"] || {};
  const dei = facts["dei"] || {};
  for (const t of tags) {
    const entry = gaap[t] || dei[t];
    if (!entry) continue;
    const bucket = entry.units || {};
    const vals = bucket[unit || "USD"] || bucket["shares"] || [];
    const fy = vals.filter(x => x.fp === "FY").sort((a,b)=>(b.end||"").localeCompare(a.end||""));
    if (fy.length > 0) return fy;
  }
  return [];
}

function parseEdgar(json) {
  const facts = json.facts || {};
  const get = (tags, unit) => { const r = xGet(facts, tags, unit); return r.length ? r[0].val : null; };
  const prior = (tags, unit) => { const r = xGet(facts, tags, unit); return r.length > 1 ? r[1].val : null; };
  const tx = get(TAGS.tax);
  const pt = get(TAGS.pretax);
  return {
    companyName: json.entityName || "",
    revenue: get(TAGS.revenue),
    cogs: get(TAGS.cogs),
    sga: get(TAGS.sga),
    rd: get(TAGS.rd),
    depreciation: get(TAGS.depreciation),
    interestExp: get(TAGS.interestExp),
    netIncome: get(TAGS.netIncome),
    cash: get(TAGS.cash),
    accountsReceivable: get(TAGS.accountsReceivable),
    inventory: get(TAGS.inventory),
    totalCurrentAssets: get(TAGS.totalCurrentAssets),
    ppe: get(TAGS.ppe),
    goodwill: get(TAGS.goodwill),
    totalAssets: get(TAGS.totalAssets),
    accountsPayable: get(TAGS.accountsPayable),
    currentDebt: get(TAGS.currentDebt),
    totalCurrentLiabilities: get(TAGS.totalCurrentLiabilities),
    longTermDebt: get(TAGS.longTermDebt),
    totalLiabilities: get(TAGS.totalLiabilities),
    totalEquity: get(TAGS.totalEquity),
    capex: get(TAGS.capex),
    dividends: get(TAGS.dividends),
    sharesOutstanding: get(TAGS.sharesOut, "shares"),
    priorRevenue: prior(TAGS.revenue),
    priorAssets: prior(TAGS.totalAssets),
    priorEquity: prior(TAGS.totalEquity),
    priorInventory: prior(TAGS.inventory),
    priorAR: prior(TAGS.accountsReceivable),
    priorAP: prior(TAGS.accountsPayable),
    taxRate: (tx != null && pt != null && pt !== 0) ? Math.abs((tx / pt) * 100) : null,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const ticker = String(req.query.ticker || '').trim().toUpperCase();
  const cikInput = String(req.query.cik || '').trim();
  const cik = cikInput || CIK_MAP[ticker];

  if (!cik) {
    return res.status(400).json({ error: 'Ticker not supported yet. Add a supported ticker or pass ?cik=##########.' });
  }

  try {
    const padded = String(cik).replace(/^0+/, '').padStart(10, '0');
    const url = `https://data.sec.gov/api/xbrl/companyfacts/CIK${padded}.json`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Stock Valuation Toolkit/1.0 (educational use; contact: support@example.com)',
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({ error: `SEC request failed: ${text.slice(0, 200)}` });
    }

    const json = await response.json();
    return res.status(200).json({ ticker, cik: padded, ...parseEdgar(json) });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unexpected server error' });
  }
}
