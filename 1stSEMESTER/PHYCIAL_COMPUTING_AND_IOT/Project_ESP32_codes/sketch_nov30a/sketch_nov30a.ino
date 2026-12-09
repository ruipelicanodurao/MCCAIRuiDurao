#include <TM1637Display.h>

constexpr int PINO_CLK_YEAR = D2;
constexpr int PINO_DIO_YEAR = D3;
constexpr int PINO_CLK_SUBJECTS = D5;
constexpr int PINO_DIO_SUBJECTS = D6;
constexpr int PINO_BOTAO_ANO_2000 = D7;
constexpr int PINO_BOTAO_ANO_2003 = D9;
constexpr int PINO_BOTAO_ANO_2006 = D10;

TM1637Display displayYEAR(PINO_CLK_YEAR, PINO_DIO_YEAR);
TM1637Display displaySUBJECTS(PINO_CLK_SUBJECTS, PINO_DIO_SUBJECTS);

void setup() {
  Serial.begin(9600);
  pinMode(PINO_BOTAO_ANO_2000, INPUT_PULLUP);
  pinMode(PINO_BOTAO_ANO_2003, INPUT_PULLUP);
  pinMode(PINO_BOTAO_ANO_2006, INPUT_PULLUP);
  displayYEAR.setBrightness(1);
  displayYEAR.showNumberDec(9999);
  displaySUBJECTS.setBrightness(1);
  displaySUBJECTS.showNumberDec(9999);
}

void loop() {
  int valorBotaoAno2000 = digitalRead(PINO_BOTAO_ANO_2000);
  int valorBotaoAno2003 = digitalRead(PINO_BOTAO_ANO_2003);
  int valorBotaoAno2006 = digitalRead(PINO_BOTAO_ANO_2006);
  
  Serial.println("botao 2000");
  Serial.println(valorBotaoAno2000);
  Serial.println("botao 2003");
  Serial.println(valorBotaoAno2003);
  Serial.println("botao 2006");
  Serial.println(valorBotaoAno2006);
  
  if (valorBotaoAno2000 == 0) {
    displayYEAR.showNumberDec(2000);
  } else if (valorBotaoAno2003 == 0) {
    displayYEAR.showNumberDec(2003);
  } else if (valorBotaoAno2006 == 0) {
    displayYEAR.showNumberDec(2006);
  } else {
    displayYEAR.clear();
  }
  
  delay(100);
}
