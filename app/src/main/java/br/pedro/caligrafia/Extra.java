package br.pedro.caligrafia;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.pdf.PdfDocument;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;

import com.google.mlkit.common.MlKitException;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.vision.digitalink.common.RecognitionCandidate;
import com.google.mlkit.vision.digitalink.recognition.DigitalInkRecognition;
import com.google.mlkit.vision.digitalink.recognition.DigitalInkRecognitionModel;
import com.google.mlkit.vision.digitalink.recognition.DigitalInkRecognitionModelIdentifier;
import com.google.mlkit.vision.digitalink.recognition.DigitalInkRecognizer;
import com.google.mlkit.vision.digitalink.recognition.DigitalInkRecognizerOptions;
import com.google.mlkit.vision.digitalink.recognition.Ink;
import com.google.mlkit.vision.digitalink.recognition.RecognitionContext;
import com.google.mlkit.vision.digitalink.recognition.WritingArea;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Recursos nativos da Caligrafia:
 *  - reconhecimento de escrita à mão no aparelho (ML Kit Digital Ink, o mesmo tipo de
 *    modelo neural do teclado de escrita do Google), usado para a busca;
 *  - montagem de PDF a partir das páginas renderizadas.
 */
public class Extra {
    final MainActivity a;
    final Map<String, DigitalInkRecognizer> reconhecedores = new HashMap<>();
    final Map<String, String> estado = new HashMap<>();   // idioma -> pronto | baixando | erro:...
    PdfDocument pdf;
    int pdfPaginas;

    Extra(MainActivity a) { this.a = a; }

    static Extra criar(MainActivity a) { return new Extra(a); }

    void fechar() {
        for (DigitalInkRecognizer r : reconhecedores.values()) try { r.close(); } catch (Exception ignored) { }
        reconhecedores.clear();
        if (pdf != null) { pdf.close(); pdf = null; }
    }

    DigitalInkRecognitionModel modelo(String idioma) throws MlKitException {
        DigitalInkRecognitionModelIdentifier id = DigitalInkRecognitionModelIdentifier.fromLanguageTag(idioma);
        if (id == null) throw new MlKitException("idioma sem modelo: " + idioma, MlKitException.INVALID_ARGUMENT);
        return DigitalInkRecognitionModel.builder(id).build();
    }

    /** Garante o modelo do idioma (baixa ~20 MB na primeira vez). Retorno: pronto | baixando | erro:... */
    @JavascriptInterface
    public String hwrPreparar(final String idioma) {
        synchronized (estado) {
            String e = estado.get(idioma);
            if ("pronto".equals(e) || "baixando".equals(e)) return e;
            estado.put(idioma, "baixando");
        }
        try {
            final DigitalInkRecognitionModel m = modelo(idioma);
            final RemoteModelManager mm = RemoteModelManager.getInstance();
            mm.isModelDownloaded(m).addOnSuccessListener(baixado -> {
                if (Boolean.TRUE.equals(baixado)) { pronto(idioma, m); return; }
                mm.download(m, new DownloadConditions.Builder().build())
                        .addOnSuccessListener(v -> pronto(idioma, m))
                        .addOnFailureListener(e -> falha(idioma, e));
            }).addOnFailureListener(e -> falha(idioma, e));
        } catch (Exception e) {
            falha(idioma, e);
        }
        return "baixando";
    }

    void pronto(String idioma, DigitalInkRecognitionModel m) {
        synchronized (estado) {
            if (!reconhecedores.containsKey(idioma))
                reconhecedores.put(idioma, DigitalInkRecognition.getClient(DigitalInkRecognizerOptions.builder(m).build()));
            estado.put(idioma, "pronto");
        }
        a.retorno("hwr-estado", true, idioma + "|pronto");
    }

    void falha(String idioma, Exception e) {
        Log.w(MainActivity.TAG, "modelo " + idioma, e);
        synchronized (estado) { estado.put(idioma, "erro:" + e.getMessage()); }
        a.retorno("hwr-estado", false, idioma + "|" + e.getMessage());
    }

    @JavascriptInterface
    public String hwrEstado(String idioma) {
        synchronized (estado) { String e = estado.get(idioma); return e == null ? "nada" : e; }
    }

    /**
     * Reconhece uma linha de escrita.
     * json: {"idioma":"pt-BR","w":..,"h":..,"pre":"contexto","tracos":[[x,y,t, x,y,t, ...], ...]}
     * Responde por __nativo(id, ok, '[{"t":texto,"s":pontuação}, ...]').
     */
    @JavascriptInterface
    public void hwrReconhecer(final String id, final String json) {
        try {
            JSONObject o = new JSONObject(json);
            String idioma = o.optString("idioma", "pt-BR");
            DigitalInkRecognizer r;
            synchronized (estado) { r = reconhecedores.get(idioma); }
            if (r == null) { a.retorno(id, false, "modelo-ausente"); hwrPreparar(idioma); return; }
            Ink.Builder ib = Ink.builder();
            JSONArray tr = o.getJSONArray("tracos");
            for (int i = 0; i < tr.length(); i++) {
                JSONArray p = tr.getJSONArray(i);
                Ink.Stroke.Builder sb = Ink.Stroke.builder();
                for (int k = 0; k + 2 < p.length(); k += 3)
                    sb.addPoint(Ink.Point.create((float) p.getDouble(k), (float) p.getDouble(k + 1), p.getLong(k + 2)));
                ib.addStroke(sb.build());
            }
            RecognitionContext.Builder cb = RecognitionContext.builder().setPreContext(o.optString("pre", ""));
            if (o.has("w") && o.has("h")) cb.setWritingArea(new WritingArea((float) o.getDouble("w"), (float) o.getDouble("h")));
            r.recognize(ib.build(), cb.build()).addOnSuccessListener(res -> {
                JSONArray out = new JSONArray();
                try {
                    for (RecognitionCandidate c : res.getCandidates()) {
                        JSONObject x = new JSONObject();
                        x.put("t", c.getText());
                        Float s = c.getScore();
                        if (s != null) x.put("s", s);
                        out.put(x);
                        if (out.length() >= 5) break;
                    }
                } catch (Exception ignored) { }
                a.retorno(id, true, out.toString());
            }).addOnFailureListener(e -> a.retorno(id, false, String.valueOf(e.getMessage())));
        } catch (Exception e) {
            a.retorno(id, false, String.valueOf(e.getMessage()));
        }
    }

    // ---------------------------------------------------------------- PDF
    @JavascriptInterface
    public void pdfIniciar() {
        if (pdf != null) pdf.close();
        pdf = new PdfDocument();
        pdfPaginas = 0;
    }

    /** Adiciona uma página (PNG em base64) com o tamanho em pontos (1/72 pol.). */
    @JavascriptInterface
    public boolean pdfPagina(String b64, int largura, int altura) {
        if (pdf == null) return false;
        try {
            byte[] b = Base64.decode(b64, Base64.DEFAULT);
            Bitmap bmp = BitmapFactory.decodeByteArray(b, 0, b.length);
            PdfDocument.Page p = pdf.startPage(new PdfDocument.PageInfo.Builder(largura, altura, ++pdfPaginas).create());
            Canvas c = p.getCanvas();
            Paint pa = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
            c.drawBitmap(bmp, new Rect(0, 0, bmp.getWidth(), bmp.getHeight()), new Rect(0, 0, largura, altura), pa);
            pdf.finishPage(p);
            bmp.recycle();
            return true;
        } catch (Exception e) {
            Log.w(MainActivity.TAG, "pdf", e);
            return false;
        }
    }

    /** Fecha o PDF e devolve em base64. */
    @JavascriptInterface
    public String pdfTerminar() {
        if (pdf == null) return "";
        try {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            pdf.writeTo(bo);
            return Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        } finally {
            pdf.close();
            pdf = null;
        }
    }
}
