<?php
// api.php
// Simple PHP backend to store contact requests and image uploads in shared hosting.

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$uploadsDir = __DIR__ . '/uploads';
$dataDir = __DIR__ . '/data';
$requestsFile = $dataDir . '/requests.json';
$imageMetaFile = $dataDir . '/images.json';

if (!is_dir($uploadsDir)) {
    mkdir($uploadsDir, 0755, true);
}
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0755, true);
}
if (!file_exists($requestsFile)) {
    file_put_contents($requestsFile, json_encode([]));
}
if (!file_exists($imageMetaFile)) {
    file_put_contents($imageMetaFile, json_encode([]));
}

function loadJson($path, $fallback) {
    $content = @file_get_contents($path);
    if ($content === false) {
        return $fallback;
    }
    $data = json_decode($content, true);
    return is_array($data) ? $data : $fallback;
}

function saveJson($path, $data) {
    file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT));
}

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'getImages':
        $images = loadJson($imageMetaFile, []);
        header('Content-Type: application/json');
        echo json_encode($images);
        break;

    case 'uploadImage':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed.']);
            break;
        }

        $section = $_POST['section'] ?? '';
        if (!$section || empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            http_response_code(400);
            echo json_encode(['error' => 'Section and image are required.']);
            break;
        }

        $uploadedTmp = $_FILES['image']['tmp_name'];
        $originalName = basename($_FILES['image']['name']);
        $targetName = time() . '-' . preg_replace('/[^A-Za-z0-9_.-]/', '_', $originalName);
        $targetPath = $uploadsDir . '/' . $targetName;

        if (!move_uploaded_file($uploadedTmp, $targetPath)) {
            http_response_code(500);
            echo json_encode(['error' => 'Unable to save uploaded image.']);
            break;
        }

        $images = loadJson($imageMetaFile, []);
        $images[$section] = 'uploads/' . $targetName;
        saveJson($imageMetaFile, $images);

        header('Content-Type: application/json');
        echo json_encode(['section' => $section, 'url' => $images[$section]]);
        break;

    case 'getRequests':
        $requests = loadJson($requestsFile, []);
        header('Content-Type: application/json');
        echo json_encode($requests);
        break;

    case 'submitRequest':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed.']);
            break;
        }

        $body = file_get_contents('php://input');
        $data = json_decode($body, true);
        if (!is_array($data) || empty($data['name']) || empty($data['email']) || empty($data['message'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing required fields.']);
            break;
        }

        $requests = loadJson($requestsFile, []);
        $newRequest = [
            'name' => trim($data['name']),
            'email' => trim($data['email']),
            'message' => trim($data['message']),
            'submittedAt' => date('c'),
        ];
        $requests[] = $newRequest;
        saveJson($requestsFile, $requests);

        header('Content-Type: application/json');
        echo json_encode($newRequest);
        break;

    case 'deleteRequest':
        if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed.']);
            break;
        }

        $index = isset($_GET['index']) ? intval($_GET['index']) : -1;
        $requests = loadJson($requestsFile, []);
        if ($index < 0 || $index >= count($requests)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid request index.']);
            break;
        }

        array_splice($requests, $index, 1);
        saveJson($requestsFile, $requests);

        header('Content-Type: application/json');
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => 'Unknown action.']);
        break;
}
