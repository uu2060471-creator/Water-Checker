/*
  AquaCheck ESP32 firmware TEMPLATE (Arduino IDE, board: ESP32 Dev Module)
  Sends "pH,TDS,NTU" as UTF-8 text, about 2 times a second, over Bluetooth LE.
  The app expects the UUIDs below and a device name that starts with "AquaCheck".

  IMPORTANT: the three convert*() functions are placeholders. You must calibrate each sensor
  (pH with buffers, TDS with a standard solution, turbidity with a certified standard) and replace
  the constants. Do not trust the numbers until you have done that.
*/
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

#define SERVICE_UUID  "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
#define READINGS_UUID "6e400003-b5a3-f393-e0a9-e50e24dcca9e"

const int PH_PIN = 34, TDS_PIN = 35, TURB_PIN = 32;   // ADC1 pins (ADC2 conflicts with BLE/WiFi)

BLECharacteristic *readings;
bool connected = false;

class ServerCb : public BLEServerCallbacks {
  void onConnect(BLEServer*) { connected = true; }
  void onDisconnect(BLEServer *s) { connected = false; s->startAdvertising(); }
};

float readVolts(int pin) {              // average 20 samples, ESP32 ADC 12-bit, 3.3 V reference
  long sum = 0; for (int i = 0; i < 20; i++) { sum += analogRead(pin); delay(2); }
  return (sum / 20.0f) * 3.3f / 4095.0f;
}

// TODO: replace with YOUR calibration (slope/offset from buffer measurements).
float convertPH(float v)   { const float slope = -5.70f, offset = 21.34f; return slope * v + offset; }
// Typical TDS-meter conversion (25 C). Calibrate with a standard solution and add temperature compensation.
float convertTDS(float v)  { return (133.42f * v * v * v - 255.86f * v * v + 857.39f * v) * 0.5f; }
// TODO: turbidity sensors are not linear and differ per module. Replace with your calibration curve.
float convertNTU(float v)  { return 0.0f; }

void setup() {
  analogReadResolution(12);
  BLEDevice::init("AquaCheck-ESP32");
  BLEServer *server = BLEDevice::createServer();
  server->setCallbacks(new ServerCb());
  BLEService *svc = server->createService(SERVICE_UUID);
  readings = svc->createCharacteristic(READINGS_UUID, BLECharacteristic::PROPERTY_NOTIFY);
  readings->addDescriptor(new BLE2902());
  svc->start();
  BLEAdvertising *adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(SERVICE_UUID);
  adv->start();
}

void loop() {
  if (connected) {
    char msg[40];
    snprintf(msg, sizeof(msg), "%.2f,%.0f,%.1f", convertPH(readVolts(PH_PIN)), convertTDS(readVolts(TDS_PIN)), convertNTU(readVolts(TURB_PIN)));
    readings->setValue((uint8_t*)msg, strlen(msg));
    readings->notify();
  }
  delay(500);
}
