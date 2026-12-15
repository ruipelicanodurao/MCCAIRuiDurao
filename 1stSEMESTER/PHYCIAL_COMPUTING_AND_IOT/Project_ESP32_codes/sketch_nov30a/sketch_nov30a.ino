#include <WiFi.h>
#include <WebServer.h>
#include <TM1637Display.h>

const char* WIFI_SSID = "iPhone de ruidurao";
const char* WIFI_PASS = "12345678";

constexpr int PINO_CLK_YEAR = D2;
constexpr int PINO_DIO_YEAR = D3;
constexpr int PINO_CLK_SUBJECTS = D5;
constexpr int PINO_DIO_SUBJECTS = D6;
constexpr int PINO_DIO_MATH = D11;
constexpr int PINO_BOTAO_ANO_2000 = D7;
constexpr int PINO_BOTAO_ANO_2003 = D9;
constexpr int PINO_BOTAO_ANO_2006 = D10;

TM1637Display displayYEAR(PINO_CLK_YEAR, PINO_DIO_YEAR);
TM1637Display displaySUBJECTS(PINO_CLK_SUBJECTS, PINO_DIO_SUBJECTS);
WebServer server(80);

const uint8_t SEG_NATH[] = {
  SEG_C | SEG_E | SEG_G,                          // n
  SEG_A | SEG_B | SEG_C | SEG_E | SEG_F | SEG_G,  // A
  SEG_D | SEG_E | SEG_F | SEG_G,                  // t
  SEG_B | SEG_C | SEG_E | SEG_F | SEG_G           // H
};

volatile int anoAtual = 0;
unsigned long ultimaMudanca = 0;
int estadoMath = -1;   // -1 força a primeira atualização

void enviarJson(int codigo, const String& corpo) {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Cache-Control", "no-store");
  server.send(codigo, "application/json", corpo);
}

void handleYear() {
  String j = "{\"year\":";
  j += (anoAtual == 0) ? "null" : String(anoAtual);
  j += "}";
  enviarJson(200, j);
}

void handleStatus() {
  String j = "{\"year\":";
  j += (anoAtual == 0) ? "null" : String(anoAtual);
  j += ",\"changedMsAgo\":" + String(millis() - ultimaMudanca);
  j += ",\"uptimeMs\":" + String(millis());
  j += ",\"rssi\":" + String(WiFi.RSSI());
  j += "}";
  enviarJson(200, j);
}

void handleOptions() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  server.send(204);
}

void handleNotFound() {
  enviarJson(404, "{\"error\":\"not found\"}");
}

void setup() {
  Serial.begin(9600);
  pinMode(PINO_BOTAO_ANO_2000, INPUT_PULLUP);
  pinMode(PINO_BOTAO_ANO_2003, INPUT_PULLUP);
  pinMode(PINO_BOTAO_ANO_2006, INPUT_PULLUP);
  pinMode(PINO_DIO_MATH, INPUT_PULLUP);
  displayYEAR.setBrightness(1);
  displaySUBJECTS.setBrightness(1);
  displaySUBJECTS.clear();
  displayYEAR.clear();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("A ligar ao Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());

  server.on("/api/year", HTTP_GET, handleYear);
  server.on("/api/year", HTTP_OPTIONS, handleOptions);
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/status", HTTP_OPTIONS, handleOptions);
  server.onNotFound(handleNotFound);
  server.begin();
}

void loop() {
  server.handleClient();

  int novo = 0;
  if (digitalRead(PINO_BOTAO_ANO_2000) == LOW) novo = 2000;
  else if (digitalRead(PINO_BOTAO_ANO_2003) == LOW) novo = 2003;
  else if (digitalRead(PINO_BOTAO_ANO_2006) == LOW) novo = 2006;

  if (novo != anoAtual) {
    anoAtual = novo;
    ultimaMudanca = millis();
    if (novo == 0) displayYEAR.clear();
    else displayYEAR.showNumberDec(novo);
  }

  int math = digitalRead(PINO_DIO_MATH);
  if (math != estadoMath) {
    estadoMath = math;
    Serial.print("MATH = ");
    Serial.println(math);
    if (math == LOW) displaySUBJECTS.setSegments(SEG_NATH);
    else displaySUBJECTS.clear();
  }

  delay(10);
}