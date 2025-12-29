"use client";

import { useState, useEffect } from "react";
import { CustomButton } from "./index";
import { stylishShirt } from "../assets";

export default function OrderDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [preview, setPreview] = useState<string>("");

  const captureCanvas = () => {
    const canvasEl = document.querySelector("canvas") as HTMLCanvasElement | null;
    return canvasEl?.toDataURL("image/png") ?? "";
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open && !loading) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading]);

  const handleChange = (e: any) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submitOrder = async () => {
    try {
      setLoading(true);

      // Get the WebGL canvas and capture a base64 PNG snapshot
      const canvasEl = document.querySelector("canvas") as HTMLCanvasElement | null;
      const shirtImageBase64 = canvasEl?.toDataURL("image/png");

      if (!shirtImageBase64) {
        alert("Unable to capture shirt image. Please try again.");
        setLoading(false);
        return;
      }

      const resp = await fetch("/api/send-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          address: form.address,
          image: shirtImageBase64,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        alert(`Failed to send order: ${err?.error ?? resp.statusText}`);
        setLoading(false);
        return;
      }

      setLoading(false);
      setOpen(false);
      alert("Order sent ✅");
    } catch (e: any) {
      alert(`Unexpected error: ${e?.message ?? String(e)}`);
      setLoading(false);
    }
  };
  

  return (
    <>
      {/* Open Button */}
        <CustomButton
          type="filled"
          title="Order Now"
          customStyles="px-4 py-2.5 font-bold text-sm whitespace-nowrap"
          handleClick={() => {
            setOpen(true);
            const dataUrl = captureCanvas();
            if (dataUrl) setPreview(dataUrl);
          }}
        />

      {/* Dialog */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 "
          onClick={() => !loading && setOpen(false)}
        >
          <div
            className=" bg-white/70 p-6 rounded-lg w-[92%] max-w-lg border border-gray-300 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <img src={stylishShirt} alt="Order" className="w-8 h-8" />
                <h2 className="text-2xl font-black text-black">Order Details</h2>
              </div>
              <button
                aria-label="Close"
                className="text-black/70 hover:text-black text-xl leading-none"
                onClick={() => !loading && setOpen(false)}
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-gray-700 mb-4">Please fill your information to complete the order.</p>

            {preview && (
              <div className="mb-4 flex items-center gap-3">
                <img src={preview} alt="Shirt preview" className="w-20 h-20 rounded-md border object-cover" />
                <span className="text-xs text-gray-600">Preview of the shirt that will be attached to your order</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col">
                <label className="text-xs text-gray-700 mb-1">Full Name</label>
                <input
                  name="name"
                  placeholder="John Doe"
                  value={form.name}
                  className="w-full bg-transparent text-sm border border-gray-300 p-2 outline-none rounded-md text-black placeholder:text-gray-500"
                  onChange={handleChange}
                />
              </div>

              <div className="flex flex-col">
                <label className="text-xs text-gray-700 mb-1">Phone Number</label>
                <input
                  name="phone"
                  placeholder="e.g. +123456789"
                  value={form.phone}
                  className="w-full bg-transparent text-sm border border-gray-300 p-2 outline-none rounded-md text-black placeholder:text-gray-500"
                  onChange={handleChange}
                />
              </div>

              <div className="flex flex-col sm:col-span-2">
                <label className="text-xs text-gray-700 mb-1">Address</label>
                <textarea
                  name="address"
                  placeholder="Street, City, Country"
                  value={form.address}
                  className="aipicker-textarea rounded-md text-black placeholder:text-gray-500"
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-4">
              <CustomButton
                type="outline"
                title="Cancel"
                customStyles="flex-1"
                handleClick={() => setOpen(false)}
              />
              <CustomButton
                type="filled"
                title={loading ? "Sending..." : "Confirm Order"}
                customStyles="flex-1"
                handleClick={submitOrder}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
