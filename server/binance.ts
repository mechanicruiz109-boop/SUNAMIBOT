import crypto from "crypto";
import type { Candle } from "./indicators";

const TESTNET_BASE = "https://demo-fapi.binance.com";
const LIVE_BASE    = "https://fapi.binance.com";

function getBase(): string {
  return process.env.TRADING_MODE === "LIVE" ? LIVE_BASE : TESTNET_BASE;
}

function sign(queryString: string): string {
  const secret = process.env.BINANCE_SECRET || "";
  return crypto.createHmac("sha256", secret).update(queryString).digest("hex");
}

async function request(
  method: "GET" | "POST" | "DELETE",
  path: string,
  params: Record<string, string | number> = {},
  signed = false
): Promise<any> {
  const apiKey = process.env.BINANCE_API_KEY || "";
  const base   = getBase();

  let queryString = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");

  if (signed) {
    const timestamp = Date.now();
    queryString += `${queryString ? "&" : ""}timestamp=${timestamp}`;
    queryString += `&signature=${sign(queryString)}`;
  }

  const url =
    method === "GET"
      ? `${base}${path}${queryString ? "?" + queryString : ""}`
      : `${base}${path}`;

  const options: RequestInit = {
    method,
    headers: {
      "X-MBX-APIKEY": apiKey,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0",
    },
    body: method !== "GET" ? queryString : undefined,
  };

  const res  = await fetch(url, options);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(`Binance error ${res.status}: ${JSON.stringify(data)}`);
  }

  return data;
}

export async function measureLatency(): Promise<number> {
  const start = Date.now();
  try {
    await fetch(`${getBase()}/fapi/v1/ping`);
    return Date.now() - start;
  } catch {
    return 999;
  }
}

export async function getPrice(symbol: string): Promise<number> {
  const data = await request("GET", "/fapi/v1/ticker/price", { symbol });
  return parseFloat(data.price);
}

export async function getCandles(
  symbol:   string,
  interval: string,
  limit:    number
): Promise<Candle[]> {
  const data = await request("GET", "/fapi/v1/klines", { symbol, interval, limit });
  return data.map((k: any[]) => ({
    open:   parseFloat(k[1]),
    high:   parseFloat(k[2]),
    low:    parseFloat(k[3]),
    close:  parseFloat(k[4]),
    volume: parseFloat(k[5]),
  }));
}

export async function getKlines(
  symbol:   string,
  interval: string,
  limit:    number
): Promise<{ close: number; high: number; low: number; volume: number }[]> {
  return getCandles(symbol, interval, limit);
}

export async function getOrderBook(
  symbol: string,
  limit = 20
): Promise<{ bids: [number, number][]; asks: [number, number][] }> {
  const data = await request("GET", "/fapi/v1/depth", { symbol, limit });
  return {
    bids: data.bids.map((b: string[]) => [parseFloat(b[0]), parseFloat(b[1])]),
    asks: data.asks.map((a: string[]) => [parseFloat(a[0]), parseFloat(a[1])]),
  };
}

export async function getRecentTrades(
  symbol: string,
  limit = 50
): Promise<{ price: number; qty: number; isBuyerMaker: boolean }[]> {
  const data = await request("GET", "/fapi/v1/trades", { symbol, limit });
  return data.map((t: any) => ({
    price:        parseFloat(t.price),
    qty:          parseFloat(t.qty),
    isBuyerMaker: t.isBuyerMaker,
  }));
}

export async function getBalance(): Promise<number> {
  const data = await request("GET", "/fapi/v2/balance", {}, true);
  const usdt = data.find((a: any) => a.asset === "USDT");
  return usdt ? parseFloat(usdt.availableBalance) : 0;
}

export async function setLeverage(symbol: string, leverage: number): Promise<void> {
  await request("POST", "/fapi/v1/leverage", { symbol, leverage }, true);
}

export async function openOrder(
  symbol:   string,
  side:     "BUY" | "SELL",
  quantity: number
): Promise<{ orderId: number; avgPrice: number }> {
  const data = await request(
    "POST",
    "/fapi/v1/order",
    { symbol, side, type: "MARKET", quantity: quantity.toFixed(3) },
    true
  );
  return {
    orderId:  data.orderId,
    avgPrice: parseFloat(data.avgPrice || data.price || "0"),
  };
}

export async function closePosition(
  symbol:   string,
  side:     "BUY" | "SELL",
  quantity: number
): Promise<{ avgPrice: number }> {
  const closeSide = side === "BUY" ? "SELL" : "BUY";
  const data = await request(
    "POST",
    "/fapi/v1/order",
    {
      symbol,
      side:       closeSide,
      type:       "MARKET",
      quantity:   quantity.toFixed(3),
      reduceOnly: "true",
    },
    true
  );
  return { avgPrice: parseFloat(data.avgPrice || data.price || "0") };
}
