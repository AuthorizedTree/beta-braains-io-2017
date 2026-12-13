from PIL import Image
import argparse

parser = argparse.ArgumentParser()

parser.add_argument("image")
parser.add_argument("x", type=int)
parser.add_argument("y", type=int)
parser.add_argument("width", type=int)
parser.add_argument("height", type=int)

parser.add_argument(
    "--threshold",
    type=int,
    default=128
)

args = parser.parse_args()

image = Image.open(args.image).convert("RGBA")

sprite = image.crop((
    args.x,
    args.y,
    args.x + args.width,
    args.y + args.height
))

alpha = sprite.getchannel("A")

mask = alpha.point(
    lambda value: 255
    if value >= args.threshold
    else 0
)

bounds = mask.getbbox()

if bounds is None:
    raise RuntimeError(
        "No solid sprite pixels found"
    )

left, top, right, bottom = bounds

solid_width = right - left
solid_height = bottom - top

offset_x = (left + right) / 2 - args.width / 2
offset_y = (top + bottom) / 2 - args.height / 2

print("Sprite dimensions:")
print(args.width, args.height)

print("Solid bounds:")
print(bounds)

print("Solid dimensions:")
print(solid_width, solid_height)

print("Collision width ratio:")
print(solid_width / args.width)

print("Collision height ratio:")
print(solid_height / args.height)

print("Center offset:")
print(offset_x, offset_y)