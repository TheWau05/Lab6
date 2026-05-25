import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config();

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured yet. Please open Settings > Secrets in Google AI Studio to enter your Gemini API key.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

const app = express();
app.use(express.json());

const PORT = 3000;

// API routes first
app.post("/api/compare", async (req, res) => {
  try {
    const { item } = req.body;
    if (!item || typeof item !== "string" || item.trim() === "") {
       res.status(400).json({ error: "Item query is required." });
       return;
    }

    const cleanedItem = item.trim();
    const client = getGeminiClient();

    const systemInstruction = `Eres un experto analista global de precios y poder de compra.
Tu tarea es estimar u obtener el precio de mercado real promedio para un artículo específico de consumo en 11 países representativos del mundo: México, Estados Unidos, China, Suiza, Reino Unido, Japón, Brasil, Australia, Alemania, India y Sudáfrica.
Todo el contenido (como itemName, description, countryName, contextNote, analysisInsights, etc.) debe estar escrito rigurosamente en Español de México agradable, fluido y profesional.
Usa la herramienta googleSearch para verificar en tiempo real los costos, devaluaciones, tasas de cambio actuales y salarios mínimos reales de cada región en el año 2026.
Consigue la tasa de conversión actual de cada divisa con respecto al Peso Mexicano (MXN).
Calcula la métrica "mxnPrice" para cada país que represente el valor convertido del artículo a Pesos Mexicanos (MXN).
Calcula "hoursToEarn" (las horas de trabajo del salario mínimo requeridas para costear el artículo) dividiendo el precio local por el salario mínimo por hora de ley local o aproximado.
Devuelve una estructura de JSON estrictamente formateada de acuerdo con el esquema proporcionado.`;

    const userPrompt = `Compara el costo detallado del artículo: "${cleanedItem}". Encuentra tarifas, equivalencias en pesos mexicanos e indicadores de salario para México, EE. UU., China, Suiza, Reino Unido, Japón, Brasil, Australia, Alemania, India y Sudáfrica. Asegúrate de responder completamente en español con la estructura JSON dada.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            itemName: {
              type: Type.STRING,
              description: "Nombre del artículo en español, ej. 'Bolsa de Papas Fritas (150g)'"
            },
            description: {
              type: Type.STRING,
              description: "Descripción breve del objeto y criterio de comparación en español."
            },
            countries: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  countryCode: {
                    type: Type.STRING,
                    description: "Código ISO de 2 letras en mayúscula: MX, US, CN, CH, GB, JP, BR, AU, DE, IN, ZA"
                  },
                  countryName: {
                    type: Type.STRING,
                    description: "Nombre completo del país en español, ej. 'Estados Unidos', 'Suiza', 'Reino Unido', etc."
                  },
                  localCurrency: {
                    type: Type.STRING,
                    description: "Código de 3 letras de la moneda local, ej. MXN, USD, CNY, CHF, GBP, JPY, BRL, AUD, EUR, INR, ZAR"
                  },
                  currencySymbol: {
                    type: Type.STRING,
                    description: "Símbolo de la divisa, ej. $, ¥, £, CHF, R$, €, ₹, R"
                  },
                  localPrice: {
                    type: Type.NUMBER,
                    description: "Precio típico estimado en la moneda del país"
                  },
                  usdPrice: {
                    type: Type.NUMBER,
                    description: "Precio de referencia convertido a dólares estadounidenses (USD)"
                  },
                  mxnPrice: {
                    type: Type.NUMBER,
                    description: "Precio principal convertido a Pesos Mexicanos (MXN) utilizando las tasas de cambio de 2026."
                  },
                  minWageHourlyLocal: {
                    type: Type.NUMBER,
                    description: "Salario mínimo por hora aproximado en la divisa local de ese país."
                  },
                  hoursToEarn: {
                    type: Type.NUMBER,
                    description: "Cantidad de horas estimadas de trabajo bajo el sueldo de ley para comprar el producto (localPrice / minWageHourlyLocal)"
                  },
                  contextNote: {
                    type: Type.STRING,
                    description: "Nota explicativa corta en español que detalla impuestos locales, aranceles agrarios, marcas o factores de coste o distribución en el país."
                  }
                },
                required: [
                  "countryCode",
                  "countryName",
                  "localCurrency",
                  "currencySymbol",
                  "localPrice",
                  "usdPrice",
                  "mxnPrice",
                  "minWageHourlyLocal",
                  "hoursToEarn",
                  "contextNote"
                ]
              }
            },
            globalAverageMxn: {
              type: Type.NUMBER,
              description: "Precio promedio global convertido a Pesos Mexicanos (MXN) entre los 11 países estudiados"
            },
            cheapestCountry: {
              type: Type.STRING,
              description: "Nombre del país en español donde el artículo resulta más barato medido en Pesos Mexicanos"
            },
            mostExpensiveCountry: {
              type: Type.STRING,
              description: "Nombre del país en español donde el artículo resulta más costoso medido en Pesos Mexicanos"
            },
            analysisInsights: {
              type: Type.STRING,
              description: "Análisis y reflexiones sintéticas en español (2 a 3 frases) sobre la distribución de costos, costos de manufactura, impuestos o poder de compra global."
            }
          },
          required: [
            "itemName",
            "description",
            "countries",
            "globalAverageMxn",
            "cheapestCountry",
            "mostExpensiveCountry",
            "analysisInsights"
          ]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response content generated from Gemini.");
    }

    // Try to parse the text as JSON, with strong resilience
    try {
      const parsedData = JSON.parse(text);
      res.json(parsedData);
    } catch (parseError) {
      console.error("JSON parsing error on Gemini output:", text, parseError);
      res.status(502).json({
        error: "Failed to parse structured comparison data from AI output.",
        rawOutput: text
      });
    }

  } catch (error: any) {
    console.error("Error executing globality comparison:", error);
    res.status(500).json({
      error: error.message || "An internal error occurred while conducting the global cost comparison."
    });
  }
});

// Vite middleware setup
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Failed to start server:", err);
});
