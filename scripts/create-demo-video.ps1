$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$artifacts = Join-Path $root "artifacts"
$frames = Join-Path $artifacts "demo-frames"
$frameList = Join-Path $artifacts "demo-frames.txt"
$audio = Join-Path $artifacts "demo-narration.wav"
$video = Join-Path $artifacts "english-speaking-coach-demo.mp4"
$narration = @"
大家好，这是一款 AI 英语口语陪练工具演示。
左侧可以选择面试、点餐、会议和旅行等真实场景。
中间是对话区，AI 会根据场景自然提问，用户可以使用麦克风实时回答，也可以在浏览器不支持语音识别时输入英文继续练习。
每一轮回答后，系统会从流利度、发音、语法和表达四个维度给出量化评分。
右侧会显示精准纠错建议，例如把不自然的点餐表达改成更地道的 I would like to order。
完成练习后，可以生成课后总结，查看总分、语速、填充词比例、目标覆盖情况和下一步练习计划。
这个 demo 使用浏览器语音能力和本地评分引擎完成端到端演示，后续可以替换为专业语音评测和大模型反馈服务。
"@

New-Item -ItemType Directory -Force -Path $frames | Out-Null

Push-Location $root
try {
  node scripts/capture-demo-frames.mjs

  Add-Type -AssemblyName System.Speech
  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $synth.Rate = 0
  $synth.Volume = 100
  $synth.SetOutputToWaveFile($audio)
  $synth.Speak($narration)
  $synth.Dispose()

  $frameListContent = @(
    "file 'demo-frames/frame-01.png'",
    "duration 17",
    "file 'demo-frames/frame-02.png'",
    "duration 17",
    "file 'demo-frames/frame-03.png'",
    "duration 17",
    "file 'demo-frames/frame-04.png'",
    "duration 17",
    "file 'demo-frames/frame-04.png'"
  )
  Set-Content -Path $frameList -Value $frameListContent -Encoding ASCII

  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
  ffmpeg -y `
    -f concat `
    -safe 0 `
    -i "$frameList" `
    -i "$audio" `
    -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p" `
    -c:v libx264 `
    -c:a aac `
    -shortest `
    "$video"

  Write-Host "Demo video created: $video"
}
finally {
  Pop-Location
}
