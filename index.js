import env from "dotenv";

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import 'dotenv/config'; // Lädt die .env automatisch

import express from "express";
import axios from "axios";
const app = express();
const port = 3000;

env.config();

// Ersatz für __dirname in ES-Modulen
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));

// Teste beim Start, ob der Key geladen wurde
const API_KEY = process.env.OPENWEATHER_API_KEY;


// 1. Pfad zur .env Datei bestimmen
const envPath = path.join(__dirname, '.env');

console.log("--- DEBUG START ---");
console.log("Gesuchter Pfad für .env:", envPath);

// 2. Prüfen, ob die Datei existiert
if (fs.existsSync(envPath)) {
    console.log("✅ Datei .env wurde gefunden!");
    
    // 3. Inhalt der Datei direkt auslesen und anzeigen
    const envContent = fs.readFileSync(envPath, 'utf8');
    console.log("Inhalt der .env Datei:\n", envContent);
} else {
    console.log("❌ FEHLER: Die Datei .env existiert nicht an diesem Pfad!");
}
console.log("--- DEBUG ENDE ---");



if (!API_KEY) {
    console.error("❌ FEHLER: OPENWEATHER_API_KEY fehlt in der .env Datei!");
}

app.get('/', (req, res) => {
    res.render('index', { result: null });
});

app.post('/check-rain', async (req, res) => {
    const city = req.body.city;
    
  //const url = `https://openweathermap.org?${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=de`;

const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=de`;
//https://api.openweathermap.org/data/2.5/forecast?q=berlin,de&appid=be6502bb27cd43b2a38fa9e80666e8b6&units=metric&lang=de


console.log("Versuche folgende URL aufzurufen:", url);
 
    console.log("🔍 Anfrage für Stadt:", city);
    console.log("🔗 URL-Check:", url);

    try {
        const response = await axios.get(url);
        
        // Datum für morgen berechnen
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        // Daten filtern
        const tomorrowForecasts = response.data.list.filter(item => 
            item.dt_txt.startsWith(tomorrowStr)
        );

        console.log(tomorrowForecasts);

        const rainDetails = tomorrowForecasts
            .filter(item => item.weather.some(w => w.main === 'Rain'))
            .map(item => ({
                time: item.dt_txt.split(' ')[1].substring(0, 5), // Holt HH:mm
                amount: item.rain ? item.rain['3h'] : 0,
                description: item.weather[0].description
            }));

        res.render('index', { 
            result: { 
                city: response.data.city.name, 
                willRain: rainDetails.length > 0, 
                date: tomorrowStr,
                details: rainDetails,
                alldetails:tomorrowForecasts
            } 
        });

    } catch (error) {
        // Detailiertes Logging im Terminal
        if (error.response) {
            console.error("API Fehler:", error.response.status, error.response.data.message);
            res.render('index', { result: { error: `API Fehler: ${error.response.data.message}` } });
        } else {
            console.error("Netzwerk/Code Fehler:", error.message);
            res.render('index', { result: { error: "Verbindung zur API fehlgeschlagen." } });
        }
    }
});

app.listen(port, () => {
    console.log(`🚀 Server läuft auf http://localhost:${port}`);
    console.log(`🔑 API-Key geladen: ${API_KEY ? "JA" : "NEIN"}`);
});
