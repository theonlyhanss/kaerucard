const fs = require("fs");
const path = require("path");
const { KaeruCard } = require("../dist");

(async () => {
    const card = new KaeruCard({
        name: "Blinding Lights",
        author: "The Weeknd",
        thumbnail: process.argv[2] || "https://s6.imgcdn.dev/YK2RLo.jpg",
        progress: 30,
        startTime: "1:23",
        endTime: "3:45",
    });

    const outDir = path.join(__dirname, "output");
    fs.mkdirSync(outDir, { recursive: true });
    const out = path.join(outDir, "card.png");
    fs.writeFileSync(out, await card.build());
    console.log("Saved", out);
})().catch((e) => { console.error(e); process.exit(1); });
