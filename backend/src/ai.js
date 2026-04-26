import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const projectRoot = path.resolve(process.cwd(), "..");
const h5ModelPath = path.join(projectRoot, "ai_engine", "gem_model.h5");
const labelsPath = path.join(projectRoot, "ai_engine", "labels.txt");
const predictorPath = path.join(projectRoot, "ai_engine", "predict_once.py");
const pythonCommand = process.env.PYTHON_COMMAND || "py";
const pythonArgs = process.env.PYTHON_COMMAND ? [] : ["-3.12"];

let aiReady = false;
let labelsLoaded = false;
let aiError = null;

export async function loadAiModel() {
  try {
    await fs.access(h5ModelPath);
    await fs.access(labelsPath);
    await fs.access(predictorPath);

    const labels = await fs.readFile(labelsPath, "utf8");
    labelsLoaded = labels.trim().length > 0;

    const { stdout } = await execFileAsync(
      pythonCommand,
      [...pythonArgs, predictorPath, "--status"],
      { cwd: projectRoot, timeout: 120000 },
    );
    const status = JSON.parse(stdout);

    aiReady = Boolean(status.ready);
    aiError = status.ready ? null : status.message;

    if (aiReady) {
      console.log("AI model is available through the Python prediction helper.");
    } else {
      console.warn(`Warning: ${aiError}`);
    }
  } catch (error) {
    aiReady = false;
    aiError = `AI helper is not ready: ${error.message}`;
    console.warn(`Warning: ${aiError}`);
  }
}

export function getAiStatus() {
  return {
    ready: aiReady,
    labels_loaded: labelsLoaded,
    model_path: h5ModelPath,
    predictor_path: predictorPath,
    message: aiReady ? "AI model is ready." : aiError || "AI model is not loaded.",
  };
}

export async function predictGem(imageBuffer) {
  if (!aiReady) {
    const error = new Error(aiError || "AI model is not loaded.");
    error.status = 503;
    throw error;
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "pinnawala-gem-"));
  const imagePath = path.join(tempDir, "upload-image");

  try {
    await fs.writeFile(imagePath, imageBuffer);
    const { stdout } = await execFileAsync(
      pythonCommand,
      [...pythonArgs, predictorPath, imagePath],
      { cwd: projectRoot, timeout: 120000 },
    );

    return JSON.parse(stdout);
  } catch (error) {
    const serviceError = new Error(`AI prediction failed: ${error.message}`);
    serviceError.status = 500;
    throw serviceError;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
