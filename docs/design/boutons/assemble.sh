assemble () 
{ 
    { 
        printf '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>%s</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n' "$2";
        cat style.part;
        cat "$3";
        printf '</x-dc>\n<script type="text/x-dc" data-dc-script data-props='"'"'{"$preview":{"width":%s,"height":%s}}'"'"'>\nclass Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}\n</script>\n</body>\n</html>\n' "$4" "$5"
    } > "$1"
}
