import { trusted } from "./src/employment/destinations.mjs";
import * as Speech from "expo-speech";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { openDatabaseAsync } from "expo-sqlite";
import { storageError } from "./src/storage-error.mjs";
import { sqliteAdapter } from "./src/sqlite.mjs";
import React, { useRef } from "react";
import { registerRootComponent } from "expo";
import {
  Alert,
  AppState,
  Linking,
  StatusBar,
  BackHandler,
  Vibration,
  Platform,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import html from "./bundle";
let secureQueue = Promise.resolve();
const localRequest = sqliteAdapter(openDatabaseAsync);
function App() {
  const ref = useRef(null);
  const voice = useRef(0);
  const [instance, setInstance] = React.useState(0);
  const interrupted = useRef(false);
  function rendererStopped() {
    if (interrupted.current) return;
    interrupted.current = true;
    Alert.alert(
      "O editor foi interrompido",
      "Reabra o Dobli para continuar da última versão salva. Alterações em andamento podem ter sido perdidas.",
      [{ text: "Reabrir o Dobli", onPress: () => setInstance((n) => n + 1) }],
      { cancelable: false },
    );
  }
  React.useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      ref.current?.injectJavaScript("window.goBack();true;");
      return true;
    });
    const pause = () =>
      ref.current?.injectJavaScript("window.dobliPause?.();true;");
    const state = AppState.addEventListener("change", (value) => {
      if (value === "background") pause();
    });
    const memory = AppState.addEventListener("memoryWarning", pause);
    return () => {
      sub.remove();
      state.remove();
      memory.remove();
    };
  }, []);
  async function message({ nativeEvent }) {
    // Do not deliver late replies to a replacement WebView.
    const view = ref.current;
    try {
      const { action, data, id } = JSON.parse(nativeEvent.data);
      if (action === "haptic") {
        if (Platform.OS === "android") Vibration.vibrate(12);
        return;
      }
      if (action === "stopVoice" || action === "voice") {
        const run = ++voice.current;
        const finish = (failed) => {
          if (run === voice.current)
            view?.injectJavaScript("window.voiceDone?.(" + failed + ");true;");
        };
        try {
          await Speech.stop();
          if (
            action === "voice" &&
            run === voice.current &&
            typeof data === "string"
          ) {
            Speech.speak(data.slice(0, 250), {
              language: "pt-BR",
              onDone: () => finish(false),
              onError: () => finish(true),
              onStopped: () => finish(false),
            });
          }
        } catch {
          finish(true);
        }
        return;
      }
      if (action === "oauth") {
        let code = null;
        const callback = "dobli://auth/callback";
        try {
          const target = new URL(data);
          if (
            ![
              "bqyfkginaeyrnwtrlbwu.supabase.co",
              "accounts.google.com",
              "www.linkedin.com",
              "linkedin.com",
            ].includes(target.host) ||
            target.protocol !== "https:" ||
            target.username ||
            target.password
          )
            return;
          const result = await WebBrowser.openAuthSessionAsync(data, callback);
          if (
            result.type === "success" &&
            result.url.startsWith(callback + "?")
          )
            code = new URL(result.url).searchParams.get("code");
        } finally {
          view?.injectJavaScript(
            "window.dobliOAuth?.(" + JSON.stringify(code) + ");true;",
          );
        }
        return;
      }
      if (action === "secure") {
        const { key, op, value } = data;
        const reply = (v, bad = false) =>
          view?.injectJavaScript(
            "window.dobliSecureReply?.(" +
              Number(id) +
              "," +
              JSON.stringify(v) +
              "," +
              bad +
              ");true;",
          );
        secureQueue = secureQueue
          .then(async () => {
            if (
              !/^dobli[.](?:session|v1[.](?:login|space[.][A-Za-z0-9_-]{0,80}))$/.test(
                key,
              )
            )
              throw Error();
            const existing = await SecureStore.getItemAsync(key);
            if (op === "read" || (op === "ensure" && existing))
              return reply(existing);
            if (key === "dobli.session" && op === "remove") {
              await SecureStore.deleteItemAsync(key);
              return reply(null);
            }
            if (
              typeof value !== "string" ||
              value.length > 2048 ||
              (op !== "ensure" && !(op === "set" && key === "dobli.session"))
            )
              throw Error();
            await SecureStore.setItemAsync(key, value, {
              keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
            });
            reply(value);
          })
          .catch(() => reply(null, true));
        return;
      }
      if (action === "storage") {
        const reply = (err, value = null) =>
          view?.injectJavaScript(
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
          reply(storageError(err));
        }
        return;
      }
      if (action === "original") {
        const types = {
          dobli: "application/octet-stream",
          pdf: "application/pdf",
          txt: "text/plain",
          docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          png: "image/png",
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
        };
        if (!Object.hasOwn(types, data.extension)) return;
        const file =
          FS.cacheDirectory +
          "Dobli-original-" +
          Date.now() +
          "." +
          data.extension;
        try {
          await FS.writeAsStringAsync(file, data.content, {
            encoding: FS.EncodingType.Base64,
          });
          await Sharing.shareAsync(file, { mimeType: types[data.extension] });
        } finally {
          await FS.deleteAsync(file, { idempotent: true });
        }
        return;
      }
      if (action === "exit") return BackHandler.exitApp();
      if (action === "copy") {
        try {
          if (!(await Clipboard.setStringAsync(data))) throw Error();
          Alert.alert(
            data.startsWith("Prévia não publicada")
              ? "Prévia copiada"
              : "Link copiado",
          );
        } catch {
          Alert.alert("Não consegui copiar", "Tente de novo.");
        }
        return;
      }
      if (
        (action === "html" || action === "savePdf") &&
        Platform.OS === "android"
      ) {
        const pdf = action === "savePdf";
        const files = FS.StorageAccessFramework;
        try {
          const folder = await files.requestDirectoryPermissionsAsync();
          if (!folder.granted) return;
          const uri = await files.createFileAsync(
            folder.directoryUri,
            "Dobli-" + Date.now(),
            pdf ? "application/pdf" : "text/html",
          );
          await files.writeAsStringAsync(uri, data, {
            encoding: pdf ? FS.EncodingType.Base64 : FS.EncodingType.UTF8,
          });
          Alert.alert(
            pdf ? "PDF salvo" : "Site salvo",
            "O arquivo está na pasta que você escolheu. Nada foi publicado.",
          );
        } catch {
          Alert.alert(
            "Não consegui salvar o arquivo",
            "Escolha outra pasta e confira o espaço disponível.",
          );
        }
        return;
      }
      if (action === "jobLink" && trusted(data, true))
        return await Linking.openURL(data);
      if (action === "link" && /^https:\/\/wa.me\//.test(data))
        return await Linking.openURL(data);
      if (!["pdf", "savePdf", "html"].includes(action)) return;
      const extension = action === "savePdf" ? "pdf" : action;
      const path = FS.cacheDirectory + "Dobli." + extension;
      try {
        await FS.writeAsStringAsync(path, data, {
          encoding:
            extension === "pdf" ? FS.EncodingType.Base64 : FS.EncodingType.UTF8,
        });
        await Sharing.shareAsync(path, {
          mimeType: extension === "pdf" ? "application/pdf" : "text/html",
          dialogTitle: "Salvar ou enviar",
        });
      } finally {
        await FS.deleteAsync(path, { idempotent: true });
      }
    } catch {
      Alert.alert("Não foi possível compartilhar", "Tente novamente.");
    }
  }
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#FFF8EC" }}>
        <StatusBar barStyle="dark-content" />
        <WebView
          key={instance}
          ref={ref}
          onLoadStart={() => {
            interrupted.current = false;
          }}
          onRenderProcessGone={rendererStopped}
          onContentProcessDidTerminate={rendererStopped}
          forceDarkOn={false}
          originWhitelist={["*"]}
          source={{ html, baseUrl: "https://dobli.invalid/" }}
          onMessage={message}
          onShouldStartLoadWithRequest={(r) =>
            r.url === "https://dobli.invalid/" ||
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
