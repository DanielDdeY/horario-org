{-# LANGUAGE CPP #-}
{-# LANGUAGE NoRebindableSyntax #-}
#if __GLASGOW_HASKELL__ >= 810
{-# OPTIONS_GHC -Wno-prepositive-qualified-module #-}
#endif
{-# OPTIONS_GHC -fno-warn-missing-import-lists #-}
{-# OPTIONS_GHC -w #-}
module Paths_horario_org (
    version,
    getBinDir, getLibDir, getDynLibDir, getDataDir, getLibexecDir,
    getDataFileName, getSysconfDir
  ) where


import qualified Control.Exception as Exception
import qualified Data.List as List
import Data.Version (Version(..))
import System.Environment (getEnv)
import Prelude


#if defined(VERSION_base)

#if MIN_VERSION_base(4,0,0)
catchIO :: IO a -> (Exception.IOException -> IO a) -> IO a
#else
catchIO :: IO a -> (Exception.Exception -> IO a) -> IO a
#endif

#else
catchIO :: IO a -> (Exception.IOException -> IO a) -> IO a
#endif
catchIO = Exception.catch

version :: Version
version = Version [0,1,0,0] []

getDataFileName :: FilePath -> IO FilePath
getDataFileName name = do
  dir <- getDataDir
  return (dir `joinFileName` name)

getBinDir, getLibDir, getDynLibDir, getDataDir, getLibexecDir, getSysconfDir :: IO FilePath




bindir, libdir, dynlibdir, datadir, libexecdir, sysconfdir :: FilePath
bindir     = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\bin"
libdir     = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\lib\\x86_64-windows-ghc-9.10.3-b42a\\horario-org-0.1.0.0-6sWd2AyggnV4Rw1ik2lAeL-horario-servidor"
dynlibdir  = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\lib\\x86_64-windows-ghc-9.10.3-b42a"
datadir    = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\share\\x86_64-windows-ghc-9.10.3-b42a\\horario-org-0.1.0.0"
libexecdir = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\libexec\\x86_64-windows-ghc-9.10.3-b42a\\horario-org-0.1.0.0"
sysconfdir = "C:\\Users\\Windows 10\\.codex\\.chatgpt-projects\\g-p-6a1e5422089c819180d527b7c65264d8\\horario-org\\.stack-work\\install\\18e55706\\etc"

getBinDir     = catchIO (getEnv "horario_org_bindir")     (\_ -> return bindir)
getLibDir     = catchIO (getEnv "horario_org_libdir")     (\_ -> return libdir)
getDynLibDir  = catchIO (getEnv "horario_org_dynlibdir")  (\_ -> return dynlibdir)
getDataDir    = catchIO (getEnv "horario_org_datadir")    (\_ -> return datadir)
getLibexecDir = catchIO (getEnv "horario_org_libexecdir") (\_ -> return libexecdir)
getSysconfDir = catchIO (getEnv "horario_org_sysconfdir") (\_ -> return sysconfdir)



joinFileName :: String -> String -> FilePath
joinFileName ""  fname = fname
joinFileName "." fname = fname
joinFileName dir ""    = dir
joinFileName dir fname
  | isPathSeparator (List.last dir) = dir ++ fname
  | otherwise                       = dir ++ pathSeparator : fname

pathSeparator :: Char
pathSeparator = '\\'

isPathSeparator :: Char -> Bool
isPathSeparator c = c == '/' || c == '\\'
