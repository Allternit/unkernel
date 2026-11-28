# SPDX-License-Identifier: GPL-2.0-or-later
# Allternit: pinned inputs of the allternit-alpine image (build.sh), sourced.
# It is upstream's Alpine pin (the aarch64 minirootfs and doas, same release)
# plus the package list below. Package versions are whatever the Alpine
# release's repositories carry on the build day; the exact versions are
# frozen in the image's packages file (alpine-<yyyymmdd>.packages.txt).
. "$guest/distro/alpine/pins.sh"
# The default image packages (CONTRACT section 8.1). `alpine-base` is the
# minirootfs's own base set plus openrc, so the image keeps busybox init.
ALLTERNIT_PACKAGES="alpine-base bash python3 nodejs npm git curl make gcc g++ musl-dev ca-certificates openssh-client coreutils"
# nodejs and npm are in community; the rest are in main.
ALLTERNIT_COMMUNITY_URL="https://dl-cdn.alpinelinux.org/alpine/v${ALPINE_VERSION%.*}/community"
