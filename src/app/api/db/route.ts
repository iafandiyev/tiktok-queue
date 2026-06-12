import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const FILE_PATH = path.join(process.cwd(), "src/data/db.json");

// Helper to read file safely
function readDB() {
  try {
    const dir = path.dirname(FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(FILE_PATH)) {
      fs.writeFileSync(
        FILE_PATH, 
        JSON.stringify({ queue: [], history: [], logs: [], counter: 0 }, null, 2), 
        "utf8"
      );
    }
    const data = fs.readFileSync(FILE_PATH, "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.error("File read error:", error);
    return { queue: [], history: [], logs: [], counter: 0 };
  }
}

// Helper to write file safely
function writeDB(data: any) {
  try {
    const dir = path.dirname(FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch (error) {
    console.error("File write error:", error);
    return false;
  }
}

export async function GET() {
  const db = readDB();
  return NextResponse.json(db);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, payload } = body;

    if (action === "save") {
      const success = writeDB(payload);
      return NextResponse.json({ success });
    }

    if (action === "get") {
      const db = readDB();
      return NextResponse.json(db);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
