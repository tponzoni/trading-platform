export const DEFAULT_PORTFOLIOS = [
    {
        id: "ebca93dd-4fac-45b6-a31e-68768f6c33c5",
        name: "Portfolio",

        currency: "USD",
        riskPercent: 2,
        stopLossPercent: 20,
        selectedSymbol: "AAPL",
        symbols: [
            "NVDA",
            "PANW",
            "FSLR",
            "RIOT",
            "AI",
            "SOUN",
            "VG",
            "PLTR",
            "SERV",
            "SPIR",
            "GOOG",
            "GRRR",
            "BROS",
            "JPM",
            "GS",
            "BLK",
            "MSFT",
            "ASML",
            "CRWD",
            "ANT",
            "TSM",
            "GE",
            "SBUX",
            "CRM",
            "V",
            "AAPL",
            "RKLB",
            "MA",
            "SPCX",
            "BKSY"
        ],
        symbolOrder: [
            "AAPL",
            "GE",
            "ASML",
            "BLK",
            "JPM",
            "GS",
            "TSM",
            "MA",
            "SPCX",
            "RKLB",
            "GRRR",
            "GOOG",
            "BKSY",
            "SPIR",
            "ANT",
            "CRWD",
            "PANW",
            "RIOT",
            "MSFT",
            "V",
            "SBUX",
            "SERV",
            "PLTR",
            "BROS",
            "CRM",
            "VG",
            "SOUN",
            "AI",
            "FSLR",
            "NVDA"
        ],
        tradeNotes: [
            {
                "symbol": "GE",
                "notes": "The price action seems to be breaking a one month of consolidation area. Volume looking steady. The uptrend may start getting momentum towards reaching the peak reached 6 months ago. Some heavy buyer volumes recorded during the valley in Novembet 2026."
            },
            {
                "symbol": "SERV",
                "notes": "This is a highly speculative trade, where with a small position size, I am betting on an acquisition by other large robotics companies, or big contracts starting to pop up."
            },
            {
                "symbol": "GRRR",
                "notes": "This is a speculative trade, where market sentiment has driven the stock price down, but this is a high-tech company and their niche is non-stop investment. Price is over 2/3 cheaper than it was six months ago. Volume seems to be holding the bottom."
            },
            {
                "symbol": "SPCX",
                "notes": "Seems to have formed a bottom in the last two months and now about to test the consolidation zone. If it breaks the $155 resistance, it should begin a potentially sharp increase if volume sustains."
            },
            {
                "symbol": "ASML",
                "notes": "Price swinging around the support level and looks to be holding."
            }
        ],
        // symbols: [
        //     "LMT",
        //     "WMT",
        //     "GAP",
        //     "DIS",
        //     "MRVL",
        //     "JNJ",
        //     "CLOV",
        //     "CLNE",
        //     "CERS",
        //     "XYZ",
        //     "AKBA",
        //     "AFRM",
        //     "ABEO",
        //     "RUN",
        //     "AMD",
        //     "GE",
        //     "BA",
        //     "RIVN",
        //     "SOFI",
        //     "JPM",
        //     "OBK",
        //     "EBC",
        //     "SBUX",
        //     "SNAP",
        //     "CRM",
        //     "ADBE",
        //     "F",
        //     "V",
        //     "SPIR",
        //     "MCD",
        //     "AAPL",
        //     "RKLB",
        //     "MA",
        //     "SPCX",
        //     "FSLR",
        //     "BKSY",
        //     "SATL",
        //     "FLY",
        //     "FANG",
        //     "MARA",
        //     "NVDA"
        // ],
        // tradeNotes: [],
        deposits: [

            {

                timestampUtc: new Date().toISOString(),

                amount: 20000,

                description: "Initial capital",

            },

        ],
    },
    // {
    //     id: "11111111-1111-1111-1111-111111111111",
    //     name: "Paper",

    //     currency: "USD",
    //     riskPercent: 1,
    //     stopLossPercent: 15,
    //     selectedSymbol: "AAPL",

    //     symbols: ["AAPL", "NVDA"],
    //     tradeNotes: [],
    //     deposits: [

    //         {

    //             timestampUtc: new Date().toISOString(),

    //             amount: 1000000,

    //             description: "Initial capital",

    //         },

    //     ],
    // },
];

// {"portfolioId":"ebca93dd-4fac-45b6-a31e-68768f6c33c5","portfolios":[{"id":"ebca93dd-4fac-45b6-a31e-68768f6c33c5","name":"Portfolio","currency":"USD","riskPercent":2,"stopLossPercent":20,"selectedSymbol":"AI","symbols":["NVDA","PANW","FSLR","RIOT","AI","SOUN","VG","PLTR","SERV","SPIR","GOOG","GRRR","BROS","JPM","GS","BLK","MSFT","ASML","CRWD","ANT","TSM","GE","SBUX","CRM","V","AAPL","RKLB","MA","SPCX","BKSY"],"tradeNotes":[{"symbol":"GE","notes":"The price action seems to be breaking a one month of consolidation area. Volume looking steady. The uptrend may start getting momentum towards reaching the peak reached 6 months ago. Some heavy buyer volumes recorded during the valley in Novembet 2026."},{"symbol":"SERV","notes":"This is a highly speculative trade, where with a small position size, I am betting on an acquisition by other large robotics companies, or big contracts starting to pop up."},{"symbol":"GRRR","notes":"This is a speculative trade, where market sentiment has driven the stock price down, but this is a high-tech company and their niche is non-stop investment. Price is over 2/3 cheaper than it was six months ago. Volume seems to be holding the bottom."},{"symbol":"SPCX","notes":"Seems to have formed a bottom in the last two months and now about to test the consolidation zone. If it breaks the $155 resistance, it should begin a potentially sharp increase if volume sustains. "},{"symbol":"ASML","notes":"Price swinging around the support level and looks to be holding."}],"deposits":[{"timestampUtc":"2026-12-08T10:35:54.724Z","amount":20000,"description":"Initial capital"}],"symbolOrder":["AAPL","GE","ASML","BLK","JPM","GS","TSM","MA","SPCX","RKLB","GRRR","GOOG","BKSY","SPIR","ANT","CRWD","PANW","RIOT","MSFT","V","SBUX","SERV","PLTR","BROS","CRM","VG","SOUN","AI","FSLR","NVDA"]}],"symbolNotes":[],"quote":{"price":4.64,"previousClose":4.57,"timestamp":1797454800,"open":4.55,"high":4.65,"low":4.33,"symbol":"AI"}}