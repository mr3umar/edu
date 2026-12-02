deployment_name=edu-ai
product_ver=1
ver_major=0
ver_minor=1
deployment_id="$deployment_name-v$product_ver-$ver_major"
registry=613804612055.dkr.ecr.eu-north-1.amazonaws.com/edu-ai/server
target=$1
target_lower="$(tr [A-Z] [a-z] <<< "$target")"
RED='\033[0;31m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
GREEN='\033[0;32m'
Cyan="\033[0;36m"
COLOR_OFF="\033[0m"

# Bold:
BPurple="\033[1;35m"
BCyan="\033[1;36m"


if [ "$1" = "" ]; then
        line='missing target env [PROD|TEST]'
        echo -e "$YELLOW $line $COLOR_OFF"
        return
fi

namespace="default"
if [ "$target" = "PROD" ]; then
        namespace="prod"
fi

image=$(kubectl get deploy/$deployment_id-$target_lower -o jsonpath="{..image}" -n $namespace)
image_name=$(echo $image | sed -E 's/(.+)[:-]v([0-9]+)\.([0-9]+)$/\1/')

if [ "${#image_name}" -lt 20 ]; then
        line="Deployment ($deployment_id-$target_lower) not exists, creating new deployment.."
        echo -e "$YELLOW $line $COLOR_OFF"
        kubectl apply -f ./deploy/$target/deployment.yaml -n $namespace
        # kubectl apply -f ./deploy/$target/service.yaml -n $namespace
        kubectl apply -f ./deploy/$target/service-internal.yaml -n $namespace

        image=$(kubectl get deploy/$deployment_id-$target_lower -o jsonpath="{..image}" -n $namespace)
        image_name=$(echo $image | sed -E 's/(.+)[:-]v([0-9]+)\.([0-9]+)$/\1/')
fi

cur_build_number=$(echo $image | sed -E 's/(.+)[:-]v([0-9]+)\.([0-9]+)\.([0-9]+).([0-9]+)$/\5/')

re='^[0-9]+$'
if ! [[ $cur_build_number =~ $re ]] ; then
   cur_build_number=1
fi

next_build_number=$(($cur_build_number+1))
cur_image_ver="$product_ver.$ver_major.$ver_minor.$cur_build_number"
new_image_ver="$product_ver.$ver_major.$ver_minor.$next_build_number"

echo -e "$BCyan Current Build Version $cur_image_ver $COLOR_OFF"
echo -e "$BCyan New Build Version $new_image_ver $COLOR_OFF"

image_name="$registry:$deployment_name-v$new_image_ver"

cd ./server
npm run build
cd -
# echo -e "$BCyan docker build --no-cache -f ./deploy/Dockerfile -t $image_name . $COLOR_OFF"
echo -e "$BCyan docker build  --build-arg CACHEBUST=$(date +%s) -f ./deploy/Dockerfile -t $image_name . $COLOR_OFF"
docker build --build-context tag-data=/Users/aburayan/Documents/repos/taj-data --no-cache -f ./deploy/Dockerfile -t $image_name .
echo -e "$BCyan Test Image: \t docker run $image_name $COLOR_OFF"
echo -e "$BCyan Access Image: \t docker run -it $image_name sh $COLOR_OFF"
echo -e "$BCyan docker push $image_name $COLOR_OFF"
# docker push $image_name
# echo -e "$BCyan kubectl set image deployment/$deployment_id-$target_lower $deployment_id-$target_lower=$image_name -n $namespace $COLOR_OFF"
# kubectl set image deployment/$deployment_id-$target_lower $deployment_id-$target_lower=$image_name -n $namespace


