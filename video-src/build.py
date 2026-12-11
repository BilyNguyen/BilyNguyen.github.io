"""Dựng video hướng dẫn: python build.py <thu-muc-tam>
Cần: pip install playwright edge-tts imageio-ffmpeg ; trình duyệt Microsoft Edge."""
import asyncio, json, subprocess, sys, pathlib
import edge_tts, imageio_ffmpeg
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path(sys.argv[1]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
VOICE, RATE = "vi-VN-HoaiMyNeural", "-5%"
PAD = 0.9  # giây nghỉ sau mỗi câu


def dur(path):
    r = subprocess.run([FF, "-i", str(path)], capture_output=True, text=True)
    t = r.stderr.split("Duration: ")[1].split(",")[0]
    h, m, s = t.split(":"); return int(h) * 3600 + int(m) * 60 + float(s)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        pg = await b.new_page(viewport={"width": 1920, "height": 1080})
        url = (HERE / "frame.html").as_uri()
        await pg.goto(url)
        scenes = await pg.evaluate("VIDEO.scenes.map(s => s.say)")
        name = await pg.evaluate("VIDEO.file")
        for i in range(len(scenes)):
            for f in (0, 1):
                await pg.goto(f"{url}?i={i}&f={f}")
                await pg.wait_for_timeout(150)
                await pg.screenshot(path=str(OUT / f"s{i:02d}_{f}.png"))
        await b.close()

    clips = []
    for i, say in enumerate(scenes):
        mp3 = OUT / f"s{i:02d}.mp3"
        txt = OUT / f"s{i:02d}.txt"
        if not (mp3.exists() and txt.exists() and txt.read_text(encoding="utf-8") == say):
            for attempt in range(6):
                try:
                    await edge_tts.Communicate(say, VOICE, rate=RATE).save(str(mp3)); break
                except Exception as e:
                    print("tts retry", i, type(e).__name__); await asyncio.sleep(3 + attempt * 3)
            else:
                raise SystemExit("TTS failed")
            txt.write_text(say, encoding="utf-8")
        d = dur(mp3) + PAD
        clip = OUT / f"s{i:02d}.mp4"
        a, bb = OUT / f"s{i:02d}_0.png", OUT / f"s{i:02d}_1.png"
        fo = max(d - 0.3, 0)
        subprocess.run([FF, "-y", "-loglevel", "error",
            "-loop", "1", "-t", f"{d:.2f}", "-i", str(a),
            "-loop", "1", "-t", f"{d:.2f}", "-i", str(bb),
            "-i", str(mp3),
            "-filter_complex",
            f"[0:v][1:v]overlay=enable='lt(mod(t,1.1),0.55)',fps=30,format=yuv420p,"
            f"fade=t=in:st=0:d=0.3,fade=t=out:st={fo:.2f}:d=0.3[v];"
            f"[2:a]apad,atrim=0:{d:.2f},aresample=48000[a]",
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-t", f"{d:.2f}", str(clip)], check=True)
        clips.append(clip)
        print(f"scene {i}: {d:.1f}s")

    lst = OUT / "list.txt"
    lst.write_text("".join(f"file '{c.as_posix()}'\n" for c in clips), encoding="utf-8")
    final = OUT / f"{name}.mp4"
    subprocess.run([FF, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-c", "copy", "-movflags", "+faststart", str(final)], check=True)
    print("OUT", final, f"{dur(final):.1f}s")

asyncio.run(main())
