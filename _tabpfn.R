# Loaded before the TabPFN chunks (see rfresh in _setup.R). Only needed to build the site:
# it points to the Python environment made by tabpfn::install_tabpfn(), and works around
# a clash between reticulate's capture of Python messages and the logging of TabPFN.
Sys.setenv(RETICULATE_PYTHON = path.expand("~/.virtualenvs/r-tabpfn/bin/python"))
reticulate::py_run_string("
import rpytools.output as _o
def _set(handler, stream):
    old = getattr(handler, 'stream', None)
    try:
        handler.stream = stream
    except AttributeError:
        pass
    return old
_o._setStream = _set
")
