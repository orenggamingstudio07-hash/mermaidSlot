# Launches Spring Boot backend (8085), Player Slot UI (5173), and Admin Profit Panel (5174)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; .\mvnw.cmd spring-boot:run"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\user'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\admin'; npm run dev"
Write-Host "Grand Express started:"
Write-Host " - Backend API : http://localhost:8085"
Write-Host " - Player Game : http://localhost:5173"
Write-Host " - Admin Panel : http://localhost:5174 (admin / admin123)"
