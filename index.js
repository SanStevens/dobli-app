import { openDatabaseAsync } from "expo-sqlite";
import { sqliteAdapter } from "./src/sqlite.mjs";
import React, { useRef } from "react";
import { registerRootComponent } from "expo";
import { Alert, Linking, StatusBar, BackHandler } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import html from "./bundle";
const localRequest = sqliteAdapter(openDatabaseAsync);
function App() {
  const ref = useRef(null);
  React.useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      ref.current?.injectJavaScript("window.goBack();true;");
      return true;
    });
    return () => sub.remove();
  }, []);
  async function message({ nativeEvent }) {
    try {
      const { action, data, id } = JSON.parse(nativeEvent.data);
      if (action === "storage") {
        const reply = (err, value = null) =>
          ref.current?.injectJavaScript(
            "window.dobliReply?.(" +
              Number(id) +
              "," +
              JSON.stringify(err) +
              "," +
              JSON.stringify(value) +
              ");true;",
          );
        try {
          reply(null, await localRequest(data));
        } catch (err) {
          reply(err.message === "conflict" ? "conflict" : "save");
        }
        return;
      }
      if (action === "exit") return BackHandler.exitApp();
      if (action === "copy") return await Clipboard.setStringAsync(data);
      if (action === "link" && /^https:\/\/wa.me\//.test(data))
        return await Linking.openURL(data);
      if (!["pdf", "html"].includes(action)) return;
      const path = FS.cacheDirectory + "Dobli." + action;
      await FS.writeAsStringAsync(path, data, {
        encoding:
          action === "pdf" ? FS.EncodingType.Base64 : FS.EncodingType.UTF8,
      });
      await Sharing.shareAsync(path, {
        mimeType: action === "pdf" ? "application/pdf" : "text/html",
        dialogTitle: "Salvar ou enviar",
      });
    } catch {
      Alert.alert("Não foi possível compartilhar", "Tente novamente.");
    }
  }
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#FFF8EC" }}>
        <StatusBar barStyle="dark-content" />
        <WebView
          ref={ref}
          originWhitelist={["*"]}
          source={{ html }}
          onMessage={message}
          onShouldStartLoadWithRequest={(r) =>
            r.url === "about:blank" ||
            r.url === "about:srcdoc" ||
            r.url.startsWith("data:text/html")
          }
          setSupportMultipleWindows={false}
          javaScriptCanOpenWindowsAutomatically={false}
          allowFileAccess={false}
          style={{ backgroundColor: "#FFF8EC" }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
registerRootComponent(App);
