require("dotenv").config();
const express = require("express");
const mqtt = require("mqtt");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Frontend folder
app.use(express.static(path.join(__dirname, "public")));

// MQTT broker
const client = mqtt.connect(process.env.MQTT_URL);

// MQTT topics
const commandTopic = "mqtt-lab/esp8266-01/led/command";
const statusTopic = "mqtt-lab/esp8266-01/led/status";

// MQTT connection
client.on("connect", () => {
    console.log("Connected to Cloud MQTT!");

    client.subscribe(statusTopic, (err) => {
        if (err) {
            console.log("Subscription error:", err);
        } else {
            console.log("Subscribed to NodeMCU status!");
        }
    });
});

client.on("error", (err) => {
    console.log("MQTT Error:", err.message);
});

// Receive NodeMCU messages
client.on("message", (topic, message) => {
    const msg = message.toString();

    console.log("NodeMCU:", msg);

    io.emit("device-message", {
        topic: topic,
        message: msg
    });
});

// Frontend connection
io.on("connection", (socket) => {
    console.log("Frontend Connected!");

    socket.on("led-command", (command) => {
        if (command !== "ON" && command !== "OFF") {
            return;
        }

        console.log("Sending command:", command);

        client.publish(commandTopic, command, (err) => {
            if (err) {
                console.log("Publish error:", err.message);
            }
        });
    });
});

// Dynamic port for hosting
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
