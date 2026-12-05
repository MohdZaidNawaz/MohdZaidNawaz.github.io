# Walkie demo: narration with Windows' built-in offline text-to-speech (System.Speech).
# Writes out/voice/line1.wav .. line8.wav and out/voice/timing.json (duration + word positions).
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$cfg = Get-Content -Raw -Encoding UTF8 (Join-Path $here 'narration.json') | ConvertFrom-Json
$outDir = Join-Path $here 'out\voice'
New-Item -ItemType Directory -Force $outDir | Out-Null

Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Speech.Synthesis;
using System.Speech.AudioFormat;
public static class WalkieTts {
  public static string Speak(string voice, int rate, string text, string path) {
    var words = new List<string>();
    using (var s = new SpeechSynthesizer()) {
      try { s.SelectVoice(voice); } catch { }
      s.Rate = rate;
      s.SetOutputToWaveFile(path, new SpeechAudioFormatInfo(44100, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
      s.SpeakProgress += (o, e) => {
        words.Add("{\"w\":\"" + e.Text.Replace("\\", "").Replace("\"", "") + "\",\"t\":" + e.AudioPosition.TotalSeconds.ToString("0.000", System.Globalization.CultureInfo.InvariantCulture) + "}");
      };
      s.Speak(text);
      s.SetOutputToNull();
      return s.Voice.Name + "|[" + string.Join(",", words) + "]";
    }
  }
}
'@

$items = @()
$i = 0
foreach ($line in $cfg.lines) {
  $i++
  $path = Join-Path $outDir "line$i.wav"
  $r = [WalkieTts]::Speak($cfg.voice, [int]$cfg.rate, $line, $path)
  $voiceUsed, $wordsJson = $r -split '\|', 2
  $bytes = (Get-Item $path).Length
  $dur = [math]::Round(($bytes - 44) / (44100 * 2), 3)
  $items += "{`"file`":`"line$i.wav`",`"text`":$(ConvertTo-Json $line -Compress),`"duration`":$($dur.ToString([Globalization.CultureInfo]::InvariantCulture)),`"words`":$wordsJson}"
  Write-Host ("line{0}: {1:N2}s  ({2})" -f $i, $dur, $voiceUsed)
}
Set-Content -Encoding UTF8 (Join-Path $outDir 'timing.json') ("[" + ($items -join ",") + "]")
