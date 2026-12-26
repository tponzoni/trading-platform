export const DEFAULT_PORTFOLIOS = [
    {
        id: "ebca93dd-4fac-45b6-a31e-68768f6c33c5",
        name: "Portfolio",

        currency: "USD",
        riskPercent: 2,
        stopLossPercent: 30,
        selectedSymbol: "AAPL",
        symbols: ["TNE.AX","SLX.AX","CBE.AX","GS","VG","RIOT","AI","SOUN","PLTR","SERV","SPIR","GOOG","GRRR","BROS","JPM","BLK","MSFT","ASML","CRWD","ANT","TSM","GE","SBUX","CRM","V","AAPL","RKLB","MA","SPCX","BKSY"],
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

                amount: 21000,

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
// {"portfolioId":"ebca93dd-4fac-45b6-a31e-68768f6c33c5","portfolios":[{"id":"ebca93dd-4fac-45b6-a31e-68768f6c33c5","name":"Portfolio","currency":"USD","riskPercent":2,"stopLossPercent":30,"selectedSymbol":"JPM","symbols":["TNE.AX","SLX.AX","CBE.AX","GS","VG","RIOT","AI","SOUN","PLTR","SERV","SPIR","GOOG","GRRR","BROS","JPM","BLK","MSFT","ASML","CRWD","ANT","TSM","GE","SBUX","CRM","V","AAPL","RKLB","MA","SPCX","BKSY"],"tradeNotes":[{"symbol":"GE","notes":"The price action seems to be breaking a one monthx of consolidation area. Volume looking steady. The uptrend may start getting momentum towards reaching the peak reached 6 months ago. Some heavy buyer volumes recorded during the valley in Novembet 2026."},{"symbol":"SERV","notes":"This is a highly speculative trade, where with a small position size, I am betting on an acquisition by other large robotics companies, or big contracts starting to pop up. They have just partnered with T1 Mobile US for 5G robot connectivity and telemetry."},{"symbol":"GRRR","notes":"This is a speculative trade, where market sentiment has driven the stock price down, but this is a high-tech company and their niche is non-stop investment. Price is over 2/3 cheaper than it was six months ago. Volume seems to be holding the bottom."},{"symbol":"SPCX","notes":"Seems to have formed a bottom in the last two months and now about to test the consolidation zone. If it breaks the $155 resistance, it should begin a potentially sharp increase if volume sustains. "},{"symbol":"ASML","notes":"Price swinging around the support level and looks to be holding."},{"symbol":"ANT","notes":"Catch the uptrend momentum until signs of reversal start to emerge. Volume increased significantly bullish on last trading date. This indicates the trend may only be in the start of a massive run, even though sone pullbacks are expected."},{"symbol":"SPIR","notes":""}],"deposits":[{"timestampUtc":"2026-12-08T10:35:54.724Z","amount":20000,"description":"Initial capital"}],"symbolOrder":["ANT","SPCX","AAPL","ASML","GRRR","PLTR","SPIR","BKSY","TSM","GE","BLK","JPM","GS","MA","RKLB","GOOG","CRWD","RIOT","MSFT","V","SBUX","SERV","BROS","CRM","SOUN","AI","VG","CBE.AX","SLX.AX","TNE.AX"],"positions":[{"symbol":"ANT","quantity":4,"averagePrice":116.3},{"symbol":"AAPL","quantity":5,"averagePrice":314.04},{"symbol":"AI","quantity":5,"averagePrice":11.31},{"symbol":"ASML","quantity":1,"averagePrice":1335.72},{"symbol":"BKSY","quantity":31,"averagePrice":15.96},{"symbol":"BLK","quantity":1,"averagePrice":1149.44},{"symbol":"GE","quantity":4,"averagePrice":335.05},{"symbol":"RKLB","quantity":8,"averagePrice":57.22},{"symbol":"JPM","quantity":3,"averagePrice":362.03},{"symbol":"TSM","quantity":2,"averagePrice":339.92},{"symbol":"MA","quantity":1,"averagePrice":665.44},{"symbol":"SPCX","quantity":4,"averagePrice":140.13},{"symbol":"GRRR","quantity":100,"averagePrice":5.64},{"symbol":"GOOG","quantity":2,"averagePrice":268.31},{"symbol":"SERV","quantity":200,"averagePrice":2.23},{"symbol":"PLTR","quantity":2,"averagePrice":182.6},{"symbol":"SBUX","quantity":4,"averagePrice":109.07},{"symbol":"RIOT","quantity":32,"averagePrice":18.04},{"symbol":"SPIR","quantity":73,"averagePrice":6.88},{"symbol":"CRWD","quantity":2,"averagePrice":250.26},{"symbol":"MSFT","quantity":1,"averagePrice":478.74},{"symbol":"V","quantity":1,"averagePrice":439.36},{"symbol":"BROS","quantity":10,"averagePrice":33.5},{"symbol":"CRM","quantity":2,"averagePrice":183.82},{"symbol":"VG","quantity":3,"averagePrice":14.22},{"symbol":"SOUN","quantity":11,"averagePrice":7.4},{"symbol":"GS","quantity":1,"averagePrice":805.57},{"symbol":"CBE.AX","quantity":5000,"averagePrice":0.211},{"symbol":"SLX.AX","quantity":361,"averagePrice":2.934},{"symbol":"TNE.AX","quantity":37,"averagePrice":30.809}]}],"symbolNotes":[{"symbol":"SPIR","notes":"Trading based on perception of a catalyst for the various wars America is going through. They will require a few space and satellite investments. Although volume does not confirm any reversal as such. "}],"quote":{"price":304.23,"previousClose":300.9,"tim