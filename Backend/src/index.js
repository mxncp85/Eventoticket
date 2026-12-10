import { app } from './app.js'
import { config } from './config.js'
import { connectDb } from './db.js'
import { startScheduler } from './scheduler.js'

await connectDb(config.mongoUri)
app.listen(config.port, '0.0.0.0', () => console.log(`API : http://localhost:${config.port}/api/v1`))
startScheduler()
