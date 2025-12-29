import { NextResponse } from "next/server";

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const { name, phone, address, image } = await req.json();

    if (!image) {
      return NextResponse.json({ error: "Image is missing in request" }, { status: 400 });
    }

    const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

    if (!TELEGRAM_CHAT_ID || !TELEGRAM_BOT_TOKEN) {
      return NextResponse.json(
        { error: "Telegram credentials are not set. Please configure TELEGRAM_CHAT_ID and TELEGRAM_BOT_TOKEN." },
        { status: 500 }
      );
    }

    const caption = `\n🛒 New Order\n👤 Name: ${name}\n📞 Phone: ${phone}\n📍 Address: ${address}\n`;
    const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`;

    // If image is an HTTP(S) URL, send JSON body (like your curl example)
    if (/^https?:\/\//i.test(image)) {
      const resp = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          photo: image,
          caption,
        }),
      });

      if (!resp.ok) {
        let errorText = "";
        try { errorText = JSON.stringify(await resp.json()); } catch { errorText = await resp.text(); }
        return NextResponse.json(
          { error: "Telegram API error (URL mode)", details: errorText },
          { status: 502 }
        );
      }

      return NextResponse.json({ success: true, mode: "url" });
    }

    // Otherwise treat as base64 and upload as multipart/form-data
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    const formData = new FormData();
    formData.append("chat_id", TELEGRAM_CHAT_ID);
    formData.append("caption", caption);
    formData.append("photo", new Blob([buffer], { type: "image/png" }), "shirt.png");

    const resp = await fetch(telegramUrl, {
      method: "POST",
      body: formData,
    });

    if (!resp.ok) {
      let errorText = "";
      try { errorText = JSON.stringify(await resp.json()); } catch { errorText = await resp.text(); }
      return NextResponse.json(
        { error: "Telegram API error (file mode)", details: errorText },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, mode: "file" });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to send order", details: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}
