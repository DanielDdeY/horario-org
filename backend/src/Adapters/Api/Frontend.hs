{-# LANGUAGE OverloadedStrings #-}

module Adapters.Api.Frontend (frontendLocal) where

import qualified Data.ByteString.Char8 as BS
import Data.Text (unpack)
import Network.HTTP.Types
import Network.Wai
import System.Directory (doesFileExist)
import System.FilePath ((</>), takeExtension)

-- La página y la API comparten origen. Solo se exponen archivos del frontend.
frontendLocal :: FilePath -> Middleware
frontendLocal raiz api peticion responder =
  case pathInfo peticion of
    "api" : resto -> api (peticion
      { pathInfo = resto
      , rawPathInfo = BS.drop 4 (rawPathInfo peticion)
      }) responder
    segmentos | requestMethod peticion == methodGet &&
                all (\s -> s /= ".." && s /= "." && not (any (`elem` ("\\:/" :: String)) (unpack s))) segmentos -> do
      let relativa = case segmentos of
            [] -> "index.html"
            _ -> foldr1 (</>) (map unpack segmentos)
          archivo = raiz </> relativa
          extension = takeExtension archivo
          mime = case extension of
            ".html" -> "text/html; charset=utf-8"
            ".css" -> "text/css; charset=utf-8"
            ".js" -> "text/javascript; charset=utf-8"
            _ -> "application/octet-stream"
      existe <- doesFileExist archivo
      if existe && extension `elem` [".html", ".css", ".js"]
        then responder (responseFile status200 [(hContentType, mime), ("Cache-Control", "no-store")] archivo Nothing)
        else api peticion responder
    _ -> api peticion responder
