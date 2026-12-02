Add-Type -AssemblyName System.Drawing

$imgRoot = Join-Path $PSScriptRoot "..\public\images"
$skipNames = @("alviero-logo-official.png", "qris-alviero.png")
$maxDim = 1600
$jpegQuality = 82
$minSizeBytes = 350 * 1024

$allFiles = Get-ChildItem -Path $imgRoot -Recurse -File | Where-Object {
    ($_.Extension -match '^\.(jpg|jpeg|png)$') -and
    ($skipNames -notcontains $_.Name.ToLower()) -and
    ($_.Length -gt $minSizeBytes)
}

Write-Host "Found $($allFiles.Count) heavy images (> 350 KB) to optimize..."

$codecJpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$codecPng  = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/png" }

$totalBefore = 0L
$totalAfter = 0L
$optimizedCount = 0
$skippedCount = 0

foreach ($file in $allFiles) {
    $origBytesLen = $file.Length
    $totalBefore += $origBytesLen

    try {
        $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
        $ms = New-Object System.IO.MemoryStream($bytes, $false)
        $srcImg = [System.Drawing.Image]::FromStream($ms)

        # Preserve EXIF Orientation (Tag 0x0112 = 274) so portrait photos stay upright!
        try {
            if ($srcImg.PropertyIdList -contains 274) {
                $prop = $srcImg.GetPropertyItem(274)
                $orient = [BitConverter]::ToUInt16($prop.Value, 0)
                switch ($orient) {
                    2 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
                    3 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
                    4 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipX) }
                    5 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
                    6 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
                    7 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
                    8 { $srcImg.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
                }
            }
        } catch {}

        $origW = $srcImg.Width
        $origH = $srcImg.Height
        $newW = $origW
        $newH = $origH

        if ($origW -gt $maxDim -or $origH -gt $maxDim) {
            if ($origW -gt $origH) {
                $newW = $maxDim
                $newH = [int][Math]::Round(($origH / $origW) * $maxDim)
            } else {
                $newH = $maxDim
                $newW = [int][Math]::Round(($origW / $origH) * $maxDim)
            }
        }

        $isPng = ($file.Extension.ToLower() -eq ".png")
        $pixelFormat = if ($isPng) { [System.Drawing.Imaging.PixelFormat]::Format32bppArgb } else { [System.Drawing.Imaging.PixelFormat]::Format24bppRgb }
        $destBmp = New-Object System.Drawing.Bitmap($newW, $newH, $pixelFormat)
        $g = [System.Drawing.Graphics]::FromImage($destBmp)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

        $rect = New-Object System.Drawing.Rectangle(0, 0, $newW, $newH)
        $g.DrawImage($srcImg, $rect)

        $tempFile = $file.FullName + ".opt_tmp"
        if ($isPng) {
            $destBmp.Save($tempFile, $codecPng, $null)
        } else {
            $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
            $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$jpegQuality)
            $destBmp.Save($tempFile, $codecJpeg, $encParams)
            $encParams.Dispose()
        }

        $g.Dispose()
        $destBmp.Dispose()
        $srcImg.Dispose()
        $ms.Dispose()

        $newLen = (Get-Item $tempFile).Length
        if ($newLen -lt $origBytesLen) {
            Move-Item -Path $tempFile -Destination $file.FullName -Force
            $totalAfter += $newLen
            $optimizedCount++
            $savedMB = [Math]::Round(($origBytesLen - $newLen) / 1MB, 2)
            if ($savedMB -ge 0.5) {
                Write-Host "  [OK] $($file.Name): $([Math]::Round($origBytesLen/1MB,2)) MB -> $([Math]::Round($newLen/1KB,0)) KB (hemat $savedMB MB)"
            }
        } else {
            Remove-Item -Path $tempFile -Force -ErrorAction SilentlyContinue
            $totalAfter += $origBytesLen
            $skippedCount++
        }
    } catch {
        Write-Host "  [SKIP] Error on $($file.Name): $($_.Exception.Message)"
        $totalAfter += $origBytesLen
        $skippedCount++
    }
}

$allNow = Get-ChildItem -Path $imgRoot -Recurse -File | Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|webp|gif)$' }
$totalFolderMB = [Math]::Round((($allNow | Measure-Object Length -Sum).Sum) / 1MB, 2)

Write-Host ""
Write-Host "========================================="
Write-Host "Optimized: $optimizedCount files | Skipped: $skippedCount files"
Write-Host "Heavy files before: $([Math]::Round($totalBefore/1MB, 2)) MB -> after: $([Math]::Round($totalAfter/1MB, 2)) MB"
Write-Host "Saved total: $([Math]::Round(($totalBefore - $totalAfter)/1MB, 2)) MB"
Write-Host "Total public/images/ size NOW: $totalFolderMB MB"
Write-Host "========================================="
